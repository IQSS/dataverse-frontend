export type DatasetWidgetType = 'citation' | 'iframe'

export function datasetWidgetCode(
  persistentId: string,
  backendUrl: string,
  widget: DatasetWidgetType
): string {
  const siteUrl = new URL(backendUrl).href.replace(/\/+$/, '')
  const query = new URLSearchParams({
    // widgets.js decodes once, then inserts this value into another URL without encoding it.
    // Keep that downstream URL encoded, including quotes used in native inline JavaScript.
    persistentId: encodeURIComponent(persistentId),
    dvUrl: siteUrl,
    widget,
    heightPx: widget === 'citation' ? '150' : '500'
  })
  const source = `${siteUrl}/resources/js/widgets.js?${query.toString()}`
  const escapedSource = source.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;'
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '"':
        return '&quot;'
      default:
        return '&#39;'
    }
  })

  return `<script id="dataverse-widget-js" src="${escapedSource}"></script>`
}
