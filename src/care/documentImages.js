import {post} from '../api/client.js'

const MAX_BYTES = 10 * 1024 * 1024
const MIME_TYPES = ['image/jpeg', 'image/png']
const EXTENSIONS = {jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png'}
export const DOCUMENT_IMAGE_ACCEPT = 'image/jpeg,image/png,.jpg,.jpeg,.png'

function fileMime(file) {
  return file.type || EXTENSIONS[file.name.split('.').pop().toLowerCase()]
}

export function documentImageError(file) {
  if (!file || !MIME_TYPES.includes(fileMime(file)) || file.size < 1 || file.size > MAX_BYTES)
    return 'Choose a JPG or PNG image up to 10 MB.'
  return ''
}

async function uploadImage(path, file) {
  const error = documentImageError(file)
  if (error) throw new Error(error)
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('Could not read the image.'))
    reader.readAsDataURL(file)
  })
  return post(path, {name: file.name, mime: fileMime(file), base64})
}

export const uploadDocumentImage = file => uploadImage('/care/documents', file)
export const uploadVerificationImage = file => uploadImage('/expert/profile/verification-image', file)
