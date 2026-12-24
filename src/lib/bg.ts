// Background removal, in the browser, on the person's own computer. The model downloads once.
let seg: Promise<(src: string) => Promise<unknown>> | null = null

export async function removeBackground(src: string, onProgress: (pct: number) => void): Promise<string> {
  if (!seg) {
    seg = (async () => {
      const { pipeline } = await import('@huggingface/transformers')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (await (pipeline as any)('background-removal', 'xrds/isnet-general-onnx-int8', {
        dtype: 'q8',
        device: 'wasm', // not webgpu: the model's MaxPool fails there
        progress_callback: (p: { status?: string; file?: string; progress?: number }) => {
          if (p.status === 'progress' && p.file?.endsWith('.onnx') && typeof p.progress === 'number') onProgress(Math.round(p.progress))
        },
      })) as (src: string) => Promise<unknown>
    })()
    seg.catch(() => { seg = null })
  }
  const run = await seg
  onProgress(100)
  const out = await run(new URL(src, location.href).href)
  const img = (Array.isArray(out) ? out[0] : out) as { toCanvas: () => HTMLCanvasElement }
  return img.toCanvas().toDataURL('image/png')
}
