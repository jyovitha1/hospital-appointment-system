import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  updateDoc,
} from 'firebase/firestore'
import { db } from '../firebase'

const ref = collection(db, 'users')

export async function fetchPatients() {
  const q = query(ref, where('role', '==', 'patient'), orderBy('name'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function fetchUsers() {
  const q = query(ref, orderBy('name'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function updateUserRole(userId, role) {
  return updateDoc(doc(db, 'users', userId), { role })
}
