import { NOSTALGIA_ATTR, NOSTALGIA_KEY } from './store'

export const NOSTALGIA_SCRIPT = `try{if(localStorage.getItem('${NOSTALGIA_KEY}')==='1')document.documentElement.setAttribute('${NOSTALGIA_ATTR}','')}catch(e){}`
