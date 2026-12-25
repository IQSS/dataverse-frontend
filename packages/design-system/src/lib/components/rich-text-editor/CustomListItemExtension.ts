import { Node, mergeAttributes } from '@tiptap/react'

export interface CustomListItemOptions {
  HTMLAttributes: Record<string, unknown>
  bulletListTypeName: string
  orderedListTypeName: string
}

export const CustomListItemExtension = Node.create<CustomListItemOptions>({
  name: 'listItem',

  addOptions() {
    return {
      HTMLAttributes: {},
      bulletListTypeName: 'bulletList',
      orderedListTypeName: 'orderedList'
    }
  },

  content: '(paragraph|heading) block*',

  defining: true,

  parseHTML() {
    return [{ tag: 'li' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['li', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0]
  },

  addKeyboardShortcuts() {
    return {
      Enter: () => this.editor.commands.splitListItem(this.name),
      Tab: () => this.editor.commands.sinkListItem(this.name),
      'Shift-Tab': () => this.editor.commands.liftListItem(this.name)
    }
  }
})
