import { Scanner } from 'app-scanner'
import { stringsFor } from './strings'

export const scanner = new Scanner()
export const t = stringsFor(scanner.language)
