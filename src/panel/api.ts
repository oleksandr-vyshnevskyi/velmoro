export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code)
  }
}

export const call = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const raw = body instanceof Blob
  let res: Response
  try {
    res = await fetch('/api' + path, {
      method,
      headers: { 'x-panel': '1', ...(raw ? { 'content-type': body.type } : body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: raw ? body : body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network')
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string }
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'server')
  return data as T
}

const SIDE = 1400

const load = async (file: File): Promise<ImageBitmap | HTMLImageElement> => {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    const img = new Image()
    img.src = URL.createObjectURL(file)
    await img.decode()
    return img
  }
}

export const shrink = async (file: File) => {
  const img = await load(file)
  const w = 'naturalWidth' in img ? img.naturalWidth : img.width
  const h = 'naturalHeight' in img ? img.naturalHeight : img.height
  const k = Math.min(1, SIDE / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * k)
  canvas.height = Math.round(h * k)
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  const to = (type: string, q: number) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, q))
  const webp = await to('image/webp', 0.8)
  const blob = webp?.type === 'image/webp' ? webp : await to('image/jpeg', 0.82)
  if (!blob) throw new Error('photo')
  return blob
}
