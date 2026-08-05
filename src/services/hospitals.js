import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  doc,
  query,
  orderBy,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore'
import { db } from '../firebase'

const ref = collection(db, 'hospitals')

export async function fetchHospitals() {
  const q = query(ref, orderBy('name'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function getHospital(id) {
  const snap = await getDoc(doc(db, 'hospitals', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function createHospital({ name, city = '', address = '', phone = '' }) {
  return addDoc(ref, {
    name,
    city,
    address,
    phone,
    createdAt: serverTimestamp(),
  })
}

export async function updateHospital(id, data) {
  const allowed = ['name', 'city', 'address', 'phone']
  const payload = {}
  for (const key of allowed) {
    if (data[key] !== undefined) payload[key] = data[key]
  }
  return updateDoc(doc(db, 'hospitals', id), payload)
}

export async function deleteHospital(id) {
  return deleteDoc(doc(db, 'hospitals', id))
}
