import * as german from '../languages/de.js'
import * as english from '../languages/en.js'
import * as albanian from '../languages/sq.js'
import { savedLanguageCode } from './languageChoice.js'

const FIRST_LANGUAGE_CODE = 'sq'
const languages = { sq: albanian, en: english, de: german }

export const languageCode = savedLanguageCode() ?? FIRST_LANGUAGE_CODE

export const words = languages[languageCode]
