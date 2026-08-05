import {
  collection,
  addDoc,
  updateDoc,
  getDocs,
  doc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../firebase'

const ref = collection(db, 'appointments')

export async function createAppointment(data) {
  return addDoc(ref, {
    patientId: data.patientId,
    doctorId: data.doctorId,
    doctorEmail: data.doctorEmail,
    slotId: data.slotId,
    specialtyId: data.specialtyId,
    date: data.date,
    startTime: data.startTime,
    endTime: data.endTime,
    reason: data.reason || '',
    status: 'booked',
    notes: '',
    createdAt: serverTimestamp(),
  })
}

export async function fetchAppointmentsByPatient(patientId) {
  const q = query(
    ref,
    where('patientId', '==', patientId),
    orderBy('date', 'desc'),
    orderBy('startTime', 'desc')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function fetchAppointmentsByDoctor(doctorId) {
  const q = query(
    ref,
    where('doctorId', '==', doctorId),
    orderBy('date', 'desc'),
    orderBy('startTime', 'desc')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function fetchAllAppointments() {
  const q = query(ref, orderBy('date', 'desc'), orderBy('startTime', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function updateAppointmentStatus(id, status) {
  return updateDoc(doc(db, 'appointments', id), {
    status,
    updatedAt: serverTimestamp(),
  })
}

export async function updateAppointment(id, data) {
  return updateDoc(doc(db, 'appointments', id), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}
