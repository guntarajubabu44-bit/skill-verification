import request from 'supertest';
import app from '../app.js';
import { Patient } from '../src/models/Patient.js';

const registration = {
  name: 'Test Applicant',
  fullName: 'Test Applicant',
  phone: '5550102030',
  password: 'SecurePass9',
  approxAgeYears: 38,
  sex: 'female',
  village: 'Example Village',
  mandal: 'Example Mandal',
  consentAccepted: true,
};

describe('Live patient self-registration', () => {
  it('creates a patient and allows sign-in with the registered phone and password', async () => {
    const response = await request(app)
      .post('/api/v1/auth/patient-register')
      .send(registration);

    expect(response.status).toBe(201);
    expect(response.body.data.patient).toMatchObject({
      name: registration.fullName,
      approxAgeYears: registration.approxAgeYears,
      sex: registration.sex,
      village: registration.village,
      mandal: registration.mandal,
    });
    expect(response.body.data.patient.patientCode).toBeTruthy();
    expect(response.body.data.accessToken).toBeTruthy();

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: registration.phone, password: registration.password });

    expect(login.status).toBe(200);
    expect(login.body.data.user.role).toBe('patient');
    expect(login.body.data.accessToken).toBeTruthy();
  });

  it('rejects duplicate phone registration without overwriting the existing patient', async () => {
    await request(app).post('/api/v1/auth/patient-register').send(registration);

    const duplicate = await request(app)
      .post('/api/v1/auth/patient-register')
      .send({ ...registration, fullName: 'Different Person', name: 'Different Person' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('PHONE_ALREADY_REGISTERED');
    const patients = await Patient.find({ 'contact.phoneLast4': '2030' });
    expect(patients).toHaveLength(1);
    expect(patients[0].name).toBe(registration.fullName);
  });

  it('requires a strong password and explicit consent', async () => {
    const noPassword = await request(app)
      .post('/api/v1/auth/patient-register')
      .send({ ...registration, password: '' });
    const noConsent = await request(app)
      .post('/api/v1/auth/patient-register')
      .send({ ...registration, phone: '5550102031', consentAccepted: false });

    expect(noPassword.status).toBe(400);
    expect(noConsent.status).toBe(400);
    expect(await Patient.countDocuments()).toBe(0);
  });
});