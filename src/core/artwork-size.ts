const displayCentimetres = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

export function formatCentimetres(value: number) {
  return value > 0 && value < .01 ? value.toPrecision(2) : displayCentimetres.format(value)
}

/** Fit the outer size of a flat work to its oriented source image. All physical sizes are in centimetres. */
export function fitImageSize(pixelWidth: number, pixelHeight: number, longEdgeCm = 70) {
  if (!Number.isFinite(pixelWidth) || !Number.isFinite(pixelHeight) || pixelWidth <= 0 || pixelHeight <= 0) {
    throw new RangeError('The source image needs a positive width and height.')
  }
  const aspect = pixelWidth / pixelHeight
  return resizeImageSize(aspect, pixelWidth >= pixelHeight ? 'width' : 'height', longEdgeCm)
}

/** Derive the companion dimension from the original ratio, independent of the rounded value shown in an input. */
export function resizeImageSize(aspect: number, axis: 'width' | 'height', cm: number) {
  if (!Number.isFinite(aspect) || aspect <= 0 || !Number.isFinite(cm) || cm <= 0) {
    throw new RangeError('Use positive image proportions and dimensions.')
  }
  return axis === 'width' ? { width: cm, height: cm / aspect } : { width: cm * aspect, height: cm }
}
