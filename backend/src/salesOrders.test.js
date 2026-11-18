import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEmployeeOrder,
  applyApproval,
  applyDelivery,
  applyInstallationDetails,
  applyInstallationFinalize,
  calculateAmcPeriod,
  computeOrderWorkflow,
} from './salesOrders.js';

const sampleOrderBody = () => ({
  requestId: 'req-1234567890abcdef',
  customer: { name: 'Apollo Hospital', phone: '9876543210', city: 'Mumbai', address: 'Andheri West' },
  paymentMethod: 'credit',
  items: [
    { productName: 'Patient Monitor CMS8000', quantity: 1, unitPrice: 45000, gstRate: 12 },
    { productName: 'Syringe Pump', quantity: 2, unitPrice: 12000, gstRate: 12 },
  ],
});

test('AMC period auto-calculates inclusive end date for 1 to 5 years including leap years', () => {
  const oneYr = calculateAmcPeriod('2026-11-18', 1);
  assert.equal(oneYr.endDate, '2027-11-17');
  assert.equal(oneYr.months, 12);
  assert.equal(oneYr.totalDays, 365);

  const threeYr = calculateAmcPeriod('2026-11-18', 3);
  assert.equal(threeYr.endDate, '2029-11-17');
  assert.equal(threeYr.months, 36);
  assert.equal(threeYr.totalDays, 1096); // 2028 is a leap year

  const fiveYr = calculateAmcPeriod('2024-02-29', 1);
  assert.equal(fiveYr.endDate, '2025-02-27');

  assert.throws(() => calculateAmcPeriod('2026-11-18', 0), /between 1 and 5/);
  assert.throws(() => calculateAmcPeriod('2026-11-18', 6), /between 1 and 5/);
});

test('full order-to-delivery-to-installation workflow transitions cleanly to completed', () => {
  const order = buildEmployeeOrder(sampleOrderBody(), { id: 'emp1', name: 'Rahul' }, new Date('2026-11-18T05:00:00Z'));
  assert.equal(order.workflowStage, 'pending_approval');
  assert.equal(order.status, 'pending');

  // Cannot deliver before approval
  assert.throws(() =>
    applyDelivery(order, { items: [{ index: 0, installationRequired: true }], podUrl: 'https://example.com/pod.jpg' }, { id: 'adm1', name: 'Admin' }),
  );

  // Stage 2: Admin approves
  const approvedPatch = applyApproval(order, { decision: 'approved', note: 'Approved by ops' }, { id: 'adm1', name: 'Admin' });
  Object.assign(order, approvedPatch);
  assert.equal(order.workflowStage, 'approved');
  assert.equal(order.status, 'processing');

  // Stage 3a: Partial delivery (item 0 delivered with installation required = true)
  const del1 = applyDelivery(
    order,
    {
      items: [{ index: 0, installationRequired: true }],
      podUrl: 'https://res.cloudinary.com/demo/image/upload/pod1.jpg',
      podName: 'pod1.jpg',
      deliveredDate: '2026-11-19',
      challanNo: 'DC-101',
    },
    { id: 'emp1', name: 'Rahul' },
  );
  Object.assign(order, del1);
  assert.equal(order.workflowStage, 'partially_delivered');
  assert.equal(order.orderItems[0].delivered, true);
  assert.equal(order.orderItems[0].installationRequired, true);
  assert.equal(order.orderItems[0].installationStatus, 'pending');
  assert.equal(order.orderItems[1].delivered, false);

  // Stage 3b: Remaining item 1 delivered WITHOUT installation
  const del2 = applyDelivery(
    order,
    {
      items: [{ index: 1, installationRequired: false }],
      podUrl: 'https://res.cloudinary.com/demo/image/upload/pod2.pdf',
      podName: 'pod2.pdf',
      deliveredDate: '2026-11-20',
    },
    { id: 'emp1', name: 'Rahul' },
  );
  Object.assign(order, del2);
  assert.equal(order.workflowStage, 'pending_installation');
  assert.equal(order.orderItems[1].installationStatus, 'not_required');

  // Stage 4a: Enter installation details + Serial Number + AMC 3 years
  const inst1 = applyInstallationDetails(
    order,
    {
      items: [
        {
          index: 0,
          serialNumber: 'SN-CMS8000-9912',
          installationDate: '2026-11-21',
          installedBy: 'Eng. Amit',
          siteLocation: 'ICU Bed 4',
          amcEnabled: true,
          amcYears: 3,
          amcAnnualRate: 5000,
        },
      ],
    },
    { id: 'adm1', name: 'Admin' },
  );
  Object.assign(order, inst1);
  assert.equal(order.workflowStage, 'pending_installation');
  assert.equal(order.orderItems[0].installationStatus, 'report_generated');
  assert.equal(order.orderItems[0].amcStartDate, '2026-11-21');
  assert.equal(order.orderItems[0].amcEndDate, '2029-11-20');
  assert.equal(order.orderItems[0].amcTotalAmount, 15000);
  assert.ok(order.orderItems[0].reportNumber.startsWith('INST-'));

  // Stage 4b (Final): Attach signed installation report
  const finalPatch = applyInstallationFinalize(
    order,
    {
      itemIndexes: [0],
      signedReportUrl: 'https://res.cloudinary.com/demo/image/upload/signed-report.pdf',
      signedReportName: 'signed-report.pdf',
      customerSignatory: 'Dr. Mehta',
    },
    { id: 'adm1', name: 'Admin' },
  );
  Object.assign(order, finalPatch);
  assert.equal(order.workflowStage, 'completed');
  assert.equal(order.status, 'delivered');
  assert.equal(order.orderItems[0].installationStatus, 'completed');
  assert.equal(order.orderItems[0].signedReportUrl, 'https://res.cloudinary.com/demo/image/upload/signed-report.pdf');
});

test('delivery without installation completes order immediately', () => {
  const order = buildEmployeeOrder(sampleOrderBody(), { id: 'emp1', name: 'Rahul' });
  Object.assign(order, applyApproval(order, { decision: 'approved' }, { id: 'adm1', name: 'Admin' }));
  Object.assign(
    order,
    applyDelivery(
      order,
      {
        items: [
          { index: 0, installationRequired: false },
          { index: 1, installationRequired: false },
        ],
        podUrl: 'https://res.cloudinary.com/demo/image/upload/pod-all.jpg',
      },
      { id: 'adm1', name: 'Admin' },
    ),
  );
  assert.equal(order.workflowStage, 'completed');
  assert.equal(order.status, 'delivered');
});

test('rejection requires reason and sets rejected/cancelled status', () => {
  const order = buildEmployeeOrder(sampleOrderBody(), { id: 'emp1', name: 'Rahul' });
  assert.throws(() => applyApproval(order, { decision: 'rejected' }, { id: 'adm1', name: 'Admin' }), /reason/);
  const patch = applyApproval(order, { decision: 'rejected', note: 'Credit limit exceeded' }, { id: 'adm1', name: 'Admin' });
  Object.assign(order, patch);
  assert.equal(order.workflowStage, 'rejected');
  assert.equal(order.status, 'cancelled');
  assert.equal(computeOrderWorkflow(order).workflowStage, 'rejected');
});
