import { hydrateRoot } from 'react-dom/client'
import type { Site } from '../shared/types'
import { App } from './App'

const data = document.getElementById('site')!
hydrateRoot(document.getElementById('root')!, <App site={JSON.parse(data.textContent!) as Site} />)
