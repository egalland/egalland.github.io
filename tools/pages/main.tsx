import {createRoot} from 'react-dom/client'
import '../../app/globals.css'
import Game from '../../app/page'

createRoot(document.getElementById('game')!).render(<Game/>)
