const pt = {
  hint: 'Aponte para um QR ou código de barras',
  gallery: 'Galeria',
  torch: 'Lanterna',
  torchOn: 'Ligada',
  reading: 'Lendo a imagem…',
  nothingFound: 'Nenhum código encontrado nessa imagem',
  imageFailed: 'Não deu para abrir essa imagem',
  several: (count: number) => `${count} códigos encontrados`,
  copy: 'Copiar',
  copied: 'Copiado',
  open: 'Abrir link',
  openFailed: 'Nenhum app abriu esse link',
  share: 'Compartilhar',
  again: 'Ler outro',
  deniedTitle: 'Câmera sem permissão',
  deniedBody: 'O Puçá usa a câmera só para ler o código. Nada é gravado nem enviado.',
  allow: 'Permitir câmera',
  settings: 'Abrir Ajustes',
  unavailableTitle: 'Câmera indisponível',
  unavailableBody: 'Não encontramos uma câmera traseira. Você ainda pode ler um código de uma imagem.',
  failedTitle: 'A câmera parou',
  failedBody: 'Outro app pode estar usando a câmera.',
  retry: 'Tentar de novo',
}

const en: typeof pt = {
  hint: 'Point at a QR or barcode',
  gallery: 'Photos',
  torch: 'Flashlight',
  torchOn: 'On',
  reading: 'Reading the picture…',
  nothingFound: 'No code found in that picture',
  imageFailed: "That picture couldn't be opened",
  several: (count) => `${count} codes found`,
  copy: 'Copy',
  copied: 'Copied',
  open: 'Open link',
  openFailed: 'No app could open that link',
  share: 'Share',
  again: 'Scan another',
  deniedTitle: 'No camera access',
  deniedBody: 'Puçá uses the camera only to read the code. Nothing is recorded or sent.',
  allow: 'Allow camera',
  settings: 'Open Settings',
  unavailableTitle: 'No camera',
  unavailableBody: 'We found no back camera. You can still read a code from a picture.',
  failedTitle: 'The camera stopped',
  failedBody: 'Another app may be using the camera.',
  retry: 'Try again',
}

export type Strings = typeof pt

export function stringsFor(language: string): Strings {
  return language.toLowerCase().startsWith('pt') ? pt : en
}
