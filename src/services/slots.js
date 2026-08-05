import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  doc,
  query,
  where,
  orderBy,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore'
import { db } from '../firebase'

const ref = collection(db, 'slots')

export async function fetchSlotsByDoctor(doctorId) {
  const q = query(
    ref,
    where('doctorId', '==', doctorId),
    orderBy('date'),
    orderBy('startTime')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function fetchAvailableSlots(doctorId) {
  const q = query(
    ref,
    where('doctorId', '==', doctorId),
    where('isBooked', '==', false),
    orderBy('date'),
    orderBy('startTime')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function createSlot(data) {
  return addDoc(ref, {
    doctorId: data.doctorId,
    date: data.date,
    startTime: data.startTime,
    endTime: data.endTime,
    isBooked: false,
    createdAt: serverTimestamp(),
  })
}

export async function updateSlot(id, data) {
  return updateDoc(doc(db, 'slots', id), data)
}

export async function markSlotBooked(slotId, appointmentId) {
  return updateDoc(doc(db, 'slots', slotId), {
    isBooked: true,
    appointmentId,
  })
}

export async function releaseSlot(slotId) {
  return updateDoc(doc(db, 'slots', slotId), {
    isBooked: false,
    appointmentId: null,
  })
}

export async function deleteSlot(id) {
  return deleteDoc(doc(db, 'slots', id))
}

export async function getSlot(id) {
  const snap = await getDoc(doc(db, 'slots', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}
