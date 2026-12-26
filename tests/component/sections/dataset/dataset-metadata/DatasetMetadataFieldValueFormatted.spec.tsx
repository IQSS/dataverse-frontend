import i18next from '@/i18n'
import { MetadataBlockInfoDisplayFormat } from '@/metadata-block-info/domain/models/MetadataBlockInfo'
import {
  joinSubFields,
  metadataFieldValueToDisplayFormat
} from '../../../../../src/sections/dataset/dataset-metadata/dataset-metadata-fields/DatasetMetadataFieldValueFormatted'
import type { DatasetMetadataSubField } from '@/dataset/domain/models/Dataset'
import { DatasetMetadataFieldValueFormatted } from '@/sections/dataset/dataset-metadata/dataset-metadata-fields/DatasetMetadataFieldValueFormatted'

describe('joinSubFields formatting logic', () => {
  const mockDisplayFormatInfo: MetadataBlockInfoDisplayFormat = {
    name: 'mock name',
    displayName: 'Mock Metadata',
    fields: {
      series: {
        displayFormat: ':',
        type: 'TEXT',
        title: 'Series',
        description: 'Series description'
      },
      software: {
        displayFormat: ',',
        type: 'TEXT',
        title: 'Software',
        description: 'Software description'
      },
      dateOfCollection: {
        displayFormat: ';',
        type: 'TEXT',
        title: 'Date of Collection',
        description: 'Date of Collection description'
      },
      otherField: {
        displayFormat: '\n',
        type: 'TEXT',
        title: 'Other Field',
        description: 'Other Field description'
      },
      datasetContact: {
        displayFormat: ':',
        type: 'TEXT',
        title: 'Dataset Contact',
        description: 'Dataset contact description'
      }
    }
  }

  it('joins with colon for colunJoinObj like series', () => {
    const seriesObj = {
      seriesName: 'series name1',
      seriesInformation: 'description'
    }

    const result = joinSubFields(seriesObj, mockDisplayFormatInfo, 'series')

    expect(result).equal('series name1: description')
  })

  it('joins with comma for commaJoinObj like software', () => {
    const metadataSubField = {
      softwareName: 'software1',
      softwareVersion: '4.0'
    }

    const result = joinSubFields(metadataSubField, mockDisplayFormatInfo, 'software')

    expect(result).equal('software1, 4.0')
  })

  it('joins with semicolon for timePeriodObj like dateOfCollection', () => {
    const metadataSubField = {
      start: '2021-01-01',
      end: '2021-12-31'
    }

    const result = joinSubFields(metadataSubField, mockDisplayFormatInfo, 'dateOfCollection')

    expect(result).equal('2021-01-01; 2021-12-31')
  })

  it('joins with line-break for other fields', () => {
    const metadataSubField = {
      field1: 'value1',
      field2: 'value2'
    }

    const result = joinSubFields(metadataSubField, mockDisplayFormatInfo, 'otherField')

    expect(result).equal('value1\n value2')
  })

  it("hides the 'datasetContactEmail' subfield when present with other subfields", () => {
    const metadataSubField = {
      datasetContactName: 'John Doe',
      datasetContactEmail: 'john@example.com'
    }

    const result = joinSubFields(metadataSubField, mockDisplayFormatInfo, 'datasetContact')

    expect(result).to.contain('John Doe')
    expect(result).to.not.contain('john@example.com')
  })

  it("returns empty string when only 'datasetContactEmail' is present", () => {
    const metadataSubField: DatasetMetadataSubField = {
      datasetContactEmail: 'john@example.com'
    }

    const result = joinSubFields(metadataSubField, mockDisplayFormatInfo, 'datasetContact')

    expect(result).equal('')
  })
})

describe('metadataFieldValueToDisplayFormat', () => {
  const mockDisplayFormatInfo: MetadataBlockInfoDisplayFormat = {
    name: 'mock name',
    displayName: 'Mock Metadata',
    fields: {
      testField: {
        displayFormat: ':',
        type: 'TEXT',
        title: 'Test Field',
        description: 'Test Field description'
      },
      series: {
        displayFormat: ':',
        type: 'TEXT',
        title: 'Series',
        description: 'Series description'
      },
      software: {
        displayFormat: ',',
        type: 'TEXT',
        title: 'Software',
        description: 'Software description'
      }
    }
  }

  describe('when metadataFieldValue is an array of objects', () => {
    it('should format array of objects using joinSubFields and join with double line breaks', () => {
      const metadataFieldValue: DatasetMetadataSubField[] = [
        { seriesName: 'Series 1', seriesInformation: 'Info 1' },
        { seriesName: 'Series 2', seriesInformation: 'Info 2' }
      ]

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'series'
      )

      expect(result).equal('Series 1: Info 1 \n \nSeries 2: Info 2')
    })

    it('should handle empty array of objects', () => {
      const metadataFieldValue: DatasetMetadataSubField[] = []

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'series'
      )

      expect(result).equal('')
    })

    it('should handle single object in array', () => {
      const metadataFieldValue: DatasetMetadataSubField[] = [
        { softwareName: 'Software 1', softwareVersion: '1.0' }
      ]

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'software'
      )

      expect(result).equal('Software 1, 1.0')
    })
  })

  describe('when metadataFieldValue is a simple array', () => {
    it('should join array elements with semicolon separator', () => {
      const metadataFieldValue = ['value1', 'value2', 'value3']

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'testField'
      )

      expect(result).equal('value1; value2; value3')
    })

    it('should handle empty array', () => {
      const metadataFieldValue: string[] = []

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'testField'
      )

      expect(result).equal('')
    })

    it('should handle single element array', () => {
      const metadataFieldValue = ['single value']

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'testField'
      )

      expect(result).equal('single value')
    })
  })

  describe('when metadataFieldValue is a single object', () => {
    it('should format single object using joinSubFields', () => {
      const metadataFieldValue = {
        field1: 'value1',
        field2: 'value2',
        field3: 'value3'
      }

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'testField'
      )

      expect(result).equal('value1: value2: value3')
    })

    it('should apply #NAME and #VALUE child displayFormats for single-valued compound fields', () => {
      const geodeticDisplayFormatInfo: MetadataBlockInfoDisplayFormat = {
        name: 'geospatial',
        displayName: 'Geospatial Metadata',
        fields: {
          geodeticModel: {
            displayFormat: ';',
            type: 'NONE',
            title: 'Geodetic Model',
            description: 'Geodetic model parameters'
          },
          horizontalDatumName: {
            displayFormat: '#NAME: #VALUE',
            type: 'TEXT',
            title: 'Horizontal Datum Name',
            description: 'Horizontal datum name'
          },
          ellipsoidName: {
            displayFormat: '#NAME: #VALUE',
            type: 'TEXT',
            title: 'Ellipsoid Name',
            description: 'Ellipsoid name'
          }
        }
      }

      const result = metadataFieldValueToDisplayFormat(
        {
          horizontalDatumName: 'WGS 84',
          ellipsoidName: 'WGS 84'
        },
        geodeticDisplayFormatInfo,
        'geodeticModel'
      )

      expect(result).equal('Horizontal Datum Name: WGS 84; Ellipsoid Name: WGS 84')
    })

    it('should apply explicit label child displayFormats for single-valued compound fields', () => {
      const dimensionsDisplayFormatInfo: MetadataBlockInfoDisplayFormat = {
        name: '3dobjects',
        displayName: '3D Objects Metadata',
        fields: {
          '3dObjectDimensions': {
            displayFormat: ';',
            type: 'NONE',
            title: 'Object Dimensions',
            description: 'General measurements of the physical object'
          },
          '3dLength': {
            displayFormat: 'Length: #VALUE',
            type: 'TEXT',
            title: 'Length',
            description: 'Rough length'
          },
          '3dWidth': {
            displayFormat: 'Width: #VALUE',
            type: 'TEXT',
            title: 'Width',
            description: 'Rough width'
          },
          '3dUnit': {
            displayFormat: 'Unit: #VALUE',
            type: 'TEXT',
            title: 'Unit',
            description: 'Unit of measurement'
          }
        }
      }

      const result = metadataFieldValueToDisplayFormat(
        {
          '3dLength': '10',
          '3dWidth': '5',
          '3dUnit': 'cm'
        },
        dimensionsDisplayFormatInfo,
        '3dObjectDimensions'
      )

      expect(result).equal('Length: 10; Width: 5; Unit: cm')
    })

    it('should handle empty object', () => {
      const metadataFieldValue = {}

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'testField'
      )

      expect(result).equal('')
    })

    it('should handle object with single property', () => {
      const metadataFieldValue = { singleField: 'single value' }

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'testField'
      )

      expect(result).equal('single value')
    })
  })

  describe('when metadataFieldValue is a string', () => {
    it('should return the string value as-is', () => {
      const metadataFieldValue = 'simple string value'

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'testField'
      )

      expect(result).equal('simple string value')
    })

    it('should handle empty string', () => {
      const metadataFieldValue = ''

      const result = metadataFieldValueToDisplayFormat(
        metadataFieldValue,
        mockDisplayFormatInfo,
        'testField'
      )

      expect(result).equal('')
    })
  })

  describe('when metadataFieldName is not provided', () => {
    it('should work with array of objects without parent field name', () => {
      const metadataFieldValue: DatasetMetadataSubField[] = [{ field1: 'value1', field2: 'value2' }]

      const result = metadataFieldValueToDisplayFormat(metadataFieldValue, mockDisplayFormatInfo)

      // Should still work but without parent display format
      expect(result).equal('value1 value2')
    })

    it('should work with other types without parent field name', () => {
      const metadataFieldValue = ['value1', 'value2']

      const result = metadataFieldValueToDisplayFormat(metadataFieldValue, mockDisplayFormatInfo)

      expect(result).equal('value1; value2')
    })
  })
})

describe('DatasetMetadataFieldValueFormatted component', () => {
  it('renders an anchor tag with correct attributes when field type is URL', () => {
    const mockDisplayFormatInfo: MetadataBlockInfoDisplayFormat = {
      name: 'mock name',
      displayName: 'Mock Metadata',
      fields: {
        urlField: {
          displayFormat: '',
          type: 'URL',
          title: 'URL Field',
          description: 'URL description'
        }
      }
    }

    const url = 'https://example.com'

    cy.mount(
      <DatasetMetadataFieldValueFormatted
        metadataFieldName="urlField"
        metadataFieldValue={url}
        metadataBlockDisplayFormatInfo={mockDisplayFormatInfo}
      />
    )

    cy.get('a')
      .should('have.attr', 'href', url)
      .and('have.attr', 'target', '_blank')
      .and('have.attr', 'rel', 'noreferrer')

    cy.contains(url)
  })

  it('renders markdown (from HTML) when field type is TEXTBOX', () => {
    const mockDisplayFormatInfo: MetadataBlockInfoDisplayFormat = {
      name: 'mock name',
      displayName: 'Mock Metadata',
      fields: {
        textBoxField: {
          displayFormat: '',
          type: 'TEXTBOX',
          title: 'Text Box Field',
          description: 'Text Box description'
        }
      }
    }

    // HTML will be converted to markdown, then rendered as HTML by ReactMarkdown
    const htmlValue = '<b>Hello</b> world'

    cy.mount(
      <DatasetMetadataFieldValueFormatted
        metadataFieldName="textBoxField"
        metadataFieldValue={htmlValue}
        metadataBlockDisplayFormatInfo={mockDisplayFormatInfo}
      />
    )

    // After transformHtmlToMarkdown + ReactMarkdown, <b> becomes <strong>
    cy.get('strong').contains('Hello')
    cy.contains('world')
  })

  it('should just render the value as markdown when field type is neither URL nor TEXTBOX', () => {
    const mockDisplayFormatInfo: MetadataBlockInfoDisplayFormat = {
      name: 'mock name',
      displayName: 'Mock Metadata',
      fields: {
        simpleField: {
          displayFormat: '',
          type: 'TEXT',
          title: 'Simple Field',
          description: 'Simple Field description'
        }
      }
    }

    const value = 'Just a simple value'

    cy.mount(
      <DatasetMetadataFieldValueFormatted
        metadataFieldName="simpleField"
        metadataFieldValue={value}
        metadataBlockDisplayFormatInfo={mockDisplayFormatInfo}
      />
    )

    cy.contains(value)
  })

  it('renders child field names for single-valued compound fields using displayFormat', () => {
    const geodeticDisplayFormatInfo: MetadataBlockInfoDisplayFormat = {
      name: 'geospatial',
      displayName: 'Geospatial Metadata',
      fields: {
        geodeticModel: {
          displayFormat: ';',
          type: 'NONE',
          title: 'Geodetic Model',
          description: 'Geodetic model parameters'
        },
        horizontalDatumName: {
          displayFormat: '#NAME: #VALUE',
          type: 'TEXT',
          title: 'Horizontal Datum Name',
          description: 'Horizontal datum name'
        },
        ellipsoidName: {
          displayFormat: '#NAME: #VALUE',
          type: 'TEXT',
          title: 'Ellipsoid Name',
          description: 'Ellipsoid name'
        }
      }
    }

    cy.mount(
      <DatasetMetadataFieldValueFormatted
        metadataFieldName="geodeticModel"
        metadataFieldValue={{
          horizontalDatumName: 'WGS 84',
          ellipsoidName: 'GRS 80'
        }}
        metadataBlockDisplayFormatInfo={geodeticDisplayFormatInfo}
      />
    )

    cy.contains('Horizontal Datum Name: WGS 84; Ellipsoid Name: GRS 80').should('exist')
  })

  it('renders repeatable primitive array fields separated by semicolons', () => {
    const subjectDisplayFormatInfo: MetadataBlockInfoDisplayFormat = {
      name: 'citation',
      displayName: 'Citation Metadata',
      fields: {
        subject: {
          displayFormat: '',
          type: 'TEXT',
          title: 'Subject',
          description: 'Dataset subject'
        }
      }
    }

    cy.mount(
      <DatasetMetadataFieldValueFormatted
        metadataFieldName="subject"
        metadataFieldValue={['Medicine, Health and Life Sciences', 'Social Sciences']}
        metadataBlockDisplayFormatInfo={subjectDisplayFormatInfo}
      />
    )

    cy.contains('Medicine, Health and Life Sciences; Social Sciences').should('exist')
  })
})

describe('Dataset publication relation labels', () => {
  const relationTypes = {
    IsCitedBy: ['Is Cited By', 'Es citado por'],
    Cites: ['Cites', 'Cita'],
    IsSupplementTo: ['Is Supplement To', 'Es suplemento de'],
    IsSupplementedBy: ['Is Supplemented By', 'Es complementado por'],
    IsReferencedBy: ['Is Referenced By', 'Es referenciado por'],
    References: ['References', 'Referencia']
  }
  const displayFormat: MetadataBlockInfoDisplayFormat = {
    name: 'citation',
    displayName: 'Citation Metadata',
    fields: {
      publication: {
        displayFormat: '',
        type: 'NONE',
        title: 'Related Publication',
        description: ''
      },
      publicationRelationType: {
        displayFormat: '#VALUE:',
        type: 'TEXT',
        title: 'Relation Type',
        description: ''
      },
      publicationCitation: {
        displayFormat: '#VALUE',
        type: 'TEXTBOX',
        title: 'Citation',
        description: ''
      }
    }
  }

  afterEach(() => cy.wrap(i18next.changeLanguage('en')))

  const languages = ['en', 'es']
  languages.forEach((language, localeIndex) => {
    it(`renders all six localized labels in ${language} without mutating metadata`, () => {
      const metadata = Object.keys(relationTypes).map((value) => ({
        publicationRelationType: value,
        publicationCitation: `Publication ${value}`
      }))
      cy.wrap(i18next.changeLanguage(language)).then(() => {
        cy.customMount(
          <DatasetMetadataFieldValueFormatted
            metadataFieldName="publication"
            metadataFieldValue={metadata}
            metadataBlockDisplayFormatInfo={displayFormat}
          />
        )
      })
      Object.entries(relationTypes).forEach(([value, labels]) => {
        cy.contains(`${labels[localeIndex]}: Publication ${value}`).should('exist')
      })
      cy.then(() => {
        expect(metadata.map((field) => field.publicationRelationType)).to.deep.equal(
          Object.keys(relationTypes)
        )
      })
    })
  })

  it('preserves unknown relation types and unrelated values', () => {
    cy.wrap(i18next.changeLanguage('es')).then(() => {
      cy.customMount(
        <DatasetMetadataFieldValueFormatted
          metadataFieldName="publication"
          metadataFieldValue={[
            {
              publicationRelationType: 'IsDerivedFrom',
              publicationCitation: 'IsCitedBy'
            }
          ]}
          metadataBlockDisplayFormatInfo={displayFormat}
        />
      )
    })
    cy.contains('IsDerivedFrom: IsCitedBy').should('exist')
  })
})
