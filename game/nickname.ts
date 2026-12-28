// Une seule règle pour la console d’accueil et la vérification du salon.
export const NAME_LIMIT=16

export function nickname(raw:unknown){
  const name=String(raw??'').normalize('NFC').trim().replace(/ +/g,' ')
  let error=''
  if(!name)error='Il te faut un pseudo pour jouer !'
  else if([...name].length>NAME_LIMIT)error='Ton pseudo peut avoir 16 caractères maximum.'
  else if(!/^[\p{L}\p{N}]/u.test(name))error='Commence ton pseudo par une lettre ou un chiffre.'
  else {
    const invalid=name.match(/[^\p{L}\p{N} ._’-]/u)?.[0]
    if(invalid)error=/[\p{P}\p{S}]/u.test(invalid)
      ? 'Retire le caractère « '+invalid+' » de ton pseudo.'
      : 'Utilise des lettres, des chiffres et des espaces dans ton pseudo.'
  }
  return {name,error}
}
