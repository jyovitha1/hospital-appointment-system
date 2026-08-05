import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../firebase'

const ref = collection(db, 'specialties')

export async function fetchSpecialties() {
  const q = query(ref, orderBy('name'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function createSpecialty({ name, description = '' }) {
  return addDoc(ref, {
    name,
    description,
    createdAt: serverTimestamp(),
  })
}

export async function updateSpecialty(id, data) {
  return updateDoc(doc(db, 'specialties', id), data)
}

export async function deleteSpecialty(id) {
  return deleteDoc(doc(db, 'specialties', id))
}

export async function getSpecialty(id) {
  const snap = await getDoc(doc(db, 'specialties', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}
