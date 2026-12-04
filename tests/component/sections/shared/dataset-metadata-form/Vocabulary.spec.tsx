import { FormProvider, useForm } from 'react-hook-form'
import i18next from '@/i18n'
import { Vocabulary } from '@/sections/shared/form/DatasetMetadataForm/MetadataForm/MetadataBlockFormFields/MetadataFormField/Fields/Vocabulary'

const relationTypes = {
  IsCitedBy: ['Is Cited By', 'Es citado por'],
  Cites: ['Cites', 'Cita'],
  IsSupplementTo: ['Is Supplement To', 'Es suplemento de'],
  IsSupplementedBy: ['Is Supplemented By', 'Es complementado por'],
  IsReferencedBy: ['Is Referenced By', 'Es referenciado por'],
  References: ['References', 'Referencia']
}

interface FormValues {
  citation: { publication: Array<Record<string, string>> }
}

function VocabularyForm({
  name = 'publicationRelationType',
  options = [...Object.keys(relationTypes), 'IsDerivedFrom'],
  onSubmit
}: {
  name?: string
  options?: string[]
  onSubmit: (values: FormValues) => void
}) {
  const form = useForm<FormValues>({
    defaultValues: { citation: { publication: [{ [name]: '' }] } }
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <Vocabulary
          name={name}
          title="Relation Type"
          displayName="Related Publication Relation Type"
          watermark=""
          description="The nature of the relationship"
          type="TEXT"
          rulesToApply={{}}
          requiredIndicator={false}
          options={options}
          metadataBlockName="citation"
          compoundParentName="publication"
          withinMultipleFieldsGroup
          fieldsArrayIndex={0}
        />
        <button type="submit">Submit</button>
      </form>
    </FormProvider>
  )
}

describe('Vocabulary publication relation labels', () => {
  afterEach(() => cy.wrap(i18next.changeLanguage('en')))

  const languages = ['en', 'es']
  languages.forEach((language, localeIndex) => {
    it(`displays all six labels in ${language} and preserves raw submissions`, () => {
      cy.wrap(i18next.changeLanguage(language)).then(() => {
        cy.customMount(<VocabularyForm onSubmit={cy.stub().as('onSubmit')} />)
      })

      Object.entries(relationTypes).forEach(([value, labels], index) => {
        cy.findByLabelText('Relation Type')
          .find(`option[value="${value}"]`)
          .should('have.text', labels[localeIndex])
        cy.findByLabelText('Relation Type').select(value).should('have.value', value)
        cy.findByRole('button', { name: 'Submit' }).click()
        cy.get('@onSubmit')
          .its(`args.${index}.0.citation.publication.0.publicationRelationType`)
          .should('equal', value)
      })

      cy.findByLabelText('Relation Type')
        .find('option[value="IsDerivedFrom"]')
        .should('have.text', 'IsDerivedFrom')
      cy.findByLabelText('Relation Type').select('IsDerivedFrom')
      cy.findByRole('button', { name: 'Submit' }).click()
      cy.get('@onSubmit')
        .its('lastCall.args.0.citation.publication.0.publicationRelationType')
        .should('equal', 'IsDerivedFrom')
    })
  })

  it('leaves matching values in unrelated controlled vocabulary unchanged', () => {
    cy.wrap(i18next.changeLanguage('es')).then(() => {
      cy.customMount(
        <VocabularyForm name="otherVocabulary" options={['IsCitedBy']} onSubmit={cy.stub()} />
      )
    })
    cy.findByLabelText('Relation Type')
      .find('option[value="IsCitedBy"]')
      .should('have.text', 'IsCitedBy')
  })
})
