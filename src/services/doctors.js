import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../firebase'

const ref = collection(db, 'doctors')

export async function fetchDoctors() {
  const q = query(ref, orderBy('name'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function fetchDoctorsBySpecialty(specialtyId) {
  const q = query(ref, where('specialtyId', '==', specialtyId), orderBy('name'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function getDoctor(id) {
  const snap = await getDoc(doc(db, 'doctors', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function getDoctorByEmail(email) {
  const q = query(ref, where('email', '==', (email || '').toLowerCase()))
  const snap = await getDocs(q)
  if (snap.empty) return null
  return { id: snap.docs[0].id, ...snap.docs[0].data() }
}

export async function createDoctor(data) {
  return addDoc(ref, {
    name: data.name,
    email: (data.email || '').toLowerCase(),
    phone: data.phone || '',
    specialtyId: data.specialtyId,
    hospitalId: data.hospitalId || '',
    qualification: data.qualification || '',
    experience: Number(data.experience) || 0,
    bio: data.bio || '',
    isActive: data.isActive ?? true,
    createdAt: serverTimestamp(),
  })
}

export async function updateDoctor(id, data) {
  const allowed = ['name', 'email', 'phone', 'specialtyId', 'hospitalId', 'qualification', 'experience', 'bio', 'isActive']
  const payload = {}
  for (const key of allowed) {
    if (data[key] !== undefined) payload[key] = data[key]
  }
  return updateDoc(doc(db, 'doctors', id), payload)
}

export async function deleteDoctor(id) {
  return deleteDoc(doc(db, 'doctors', id))
}
