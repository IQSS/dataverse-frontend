import {
  datasetWidgetCode,
  DatasetWidgetType
} from '@/sections/dataset-thumbnails-and-widgets/datasetWidgetCode'

function parseWidget(code: string) {
  const document = new DOMParser().parseFromString(code, 'text/html')
  const script = document.getElementById('dataverse-widget-js') as HTMLScriptElement
  const source = script.src
  // Match the native widgets.js parser, including its single URI-decode pass.
  const params: Record<string, string> = {}
  source
    .split('?')[1]
    .split('&')
    .forEach((entry) => {
      const [key, value] = entry.split('=')
      params[key] = decodeURIComponent(value.replace(/\+/g, ' '))
    })
  return { document, script, source: new URL(source), params }
}

describe('datasetWidgetCode native compatibility', () => {
  const persistentId = 'doi:10.5072/FK2/ABC123'
  const siteUrl = 'https://backend.example.org/deployed/dataverse'

  ;[
    { widget: 'citation' as DatasetWidgetType, height: '150' },
    { widget: 'iframe' as DatasetWidgetType, height: '500' }
  ].forEach(({ widget, height }) => {
    it(`generates the native ${widget} script with its backend site, deployment path and height`, () => {
      const code = datasetWidgetCode(persistentId, `${siteUrl}///`, widget)
      const { document, script, source, params } = parseWidget(code)

      expect(document.querySelectorAll('script')).to.have.length(1)
      expect(script.textContent).to.equal('')
      expect(script.id).to.equal('dataverse-widget-js')
      expect(source.origin).to.equal('https://backend.example.org')
      expect(source.pathname).to.equal('/deployed/dataverse/resources/js/widgets.js')
      expect(params.dvUrl).to.equal(siteUrl)
      expect(params.widget).to.equal(widget)
      expect(params.heightPx).to.equal(height)
      expect(decodeURIComponent(params.persistentId)).to.equal(persistentId)
      expect(code).to.contain('&amp;dvUrl=')
      expect(code).to.contain(`&amp;widget=${widget}&amp;heightPx=${height}`)
    })
  })

  it('preserves a backend at the site root without a trailing slash', () => {
    const { source, params } = parseWidget(
      datasetWidgetCode(persistentId, 'https://backend.example.org', 'citation')
    )

    expect(source.pathname).to.equal('/resources/js/widgets.js')
    expect(params.dvUrl).to.equal('https://backend.example.org')
  })

  const unusualPersistentIds = [
    'doi:10.5072/FK2/A+B C&D=E?F#G%H',
    'hdl:1902.1/日本語-ñ-é-😀',
    'doi:10.5072/"\'><script>alert("injected")</script>&widget=search'
  ]

  unusualPersistentIds.forEach((pid) => {
    ;(['citation', 'iframe'] as const).forEach((widget) => {
      it(`preserves ${JSON.stringify(pid)} through the native ${widget} iframe URL`, () => {
        const { document, script, params } = parseWidget(datasetWidgetCode(pid, siteUrl, widget))
        // widgets.js concatenates the parsed PID directly into the iframe query.
        const frameUrl = new URL(
          widget === 'citation'
            ? `${params.dvUrl}/iframe.xhtml?persistentId=${params.persistentId}`
            : `${params.dvUrl}/dataset.xhtml?persistentId=${params.persistentId}&widget=dataset@${params.persistentId}`
        )

        expect(frameUrl.searchParams.get('persistentId')).to.equal(pid)
        expect(params.widget).to.equal(widget)
        expect(frameUrl.hash).to.equal('')
        expect(document.querySelectorAll('script')).to.have.length(1)
        expect(document.querySelectorAll('[onerror], [onload], iframe, img')).to.have.length(0)
        expect(script.attributes).to.have.length(2)
        expect(script.textContent).to.equal('')
        // It is also concatenated into a double-quoted native JavaScript string.
        expect(params.persistentId).not.to.match(/["<>\r\n]/)
        if (widget === 'iframe') {
          expect(frameUrl.searchParams.get('widget')).to.equal(`dataset@${pid}`)
        }
      })
    })
  })

  it('keeps a quoted backend URL safe after the native parser decodes it', () => {
    const backendWithQuotes = 'https://backend.example.org/path"\'<> &\r\n'
    const { document, script, source, params } = parseWidget(
      datasetWidgetCode(persistentId, backendWithQuotes, 'citation')
    )

    // The native widget interpolates dvUrl into both a URL and a quoted JS string.
    expect(params.dvUrl).to.equal("https://backend.example.org/path%22'%3C%3E%20&")
    expect(params.dvUrl).to.contain('%22')
    expect(params.dvUrl).not.to.match(/["<>\r\n]/)
    const frameUrl = new URL(`${params.dvUrl}/iframe.xhtml?persistentId=${params.persistentId}`)
    expect(frameUrl.origin).to.equal('https://backend.example.org')
    expect(frameUrl.pathname).to.equal("/path%22'%3C%3E%20&/iframe.xhtml")
    expect(frameUrl.searchParams.get('persistentId')).to.equal(persistentId)
    expect(source.pathname).to.equal("/path%22'%3C%3E%20&/resources/js/widgets.js")
    expect(script.attributes).to.have.length(2)
    expect(script.textContent).to.equal('')
    expect(document.querySelectorAll('script')).to.have.length(1)
    expect(document.querySelectorAll('[onerror], [onload], iframe, img')).to.have.length(0)
  })
})
