import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
export const applicationCollection = process.env.MONGODB_CAREER_APPLICATIONS_COLLECTION || 'careerapplications';
export const applicationStatuses = ['new', 'reviewed', 'shortlisted', 'interview', 'selected', 'rejected'];
export function validateApplication(body) {
  if (!/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId || '')) throw new Error('Reopen the application form and try again.');
  const limits = { name: 160, email: 254, phone: 30, experience: 250, city: 250, message: 5000, resumeUrl: 1500, resumeName: 250 };
  const data = Object.fromEntries(Object.entries(limits).map(([key, limit]) => {
    const value = String(body[key] || '').trim();
    if (value.length > limit) throw new Error(key + ' is too long.');
    return [key, value];
  }));
  if (!data.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || !/^\+?[\d\s()-]{10,30}$/.test(data.phone) || data.phone.replace(/\D/g, '').length < 10 || !data.experience || !data.city) throw new Error('Enter a name, valid email and phone, experience and city.');
  data.email = data.email.toLowerCase();
  if (data.resumeUrl) {
    const url = new URL(data.resumeUrl);
    if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' || url.username || url.password) throw new Error('Upload a valid resume file.');
  }
  if (body.jobId && !ObjectId.isValid(String(body.jobId))) throw new Error('Invalid job.');
  return { ...data, _id: new ObjectId(createHash('sha256').update('application:' + body.requestId).digest('hex').slice(0, 24)), jobId: body.jobId ? String(body.jobId) : null };
}
