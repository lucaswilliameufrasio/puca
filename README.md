<img src="design/icon.svg" width="96" alt="">

# Puçá

**Puçá é um leitor de QR code e código de barras para Android e iOS.** Você abre, aponta a câmera
e vê o que está escrito no código. Daí escolhe: copiar, compartilhar ou abrir o link.

| Aponte | Confira antes de abrir | Leia código de barras |
|:---:|:---:|:---:|
| <img src="docs/prints/camera.png" width="250" alt="Câmera em tela cheia com um QR code dentro da moldura e o botão Galeria embaixo"> | <img src="docs/prints/link.png" width="250" alt="Resultado de um QR code: o endereço inteiro e os botões Abrir link, Copiar, Compartilhar e Ler outro"> | <img src="docs/prints/ean.png" width="250" alt="Resultado de um código de barras EAN-13: o número e os botões Copiar, Compartilhar e Ler outro"> |

<sub>Prints do app no emulador Android, com uma imagem de teste no lugar da câmera.</sub>

## Para que serve

- **Ver para onde um QR leva** antes de abrir o site.
- **Copiar o número de um produto ou boleto** sem digitar. No boleto, o Puçá mostra os 44 dígitos do código de barras, não a linha digitável.
- **Ler um código que já está no celular**, como um print ou uma foto recebida, pela galeria.
- **Escolher entre vários códigos** quando a imagem tem mais de um.

## O que ele resolve

Ler um código é uma tarefa de segundos. Não deveria exigir cadastro, mostrar anúncio nem abrir um
site sem você ver o endereço. O Puçá faz só a leitura:

- **Nada sai do aparelho.** A imagem e o resultado são processados nele. Não há conta, anúncio nem telemetria.
- **Nenhum link abre sozinho.** O endereço aparece inteiro, e só `http` e `https` ganham o botão de abrir.
- **Código de barras é conferido.** Na câmera, o número só aparece quando duas leituras seguidas concordam, porque um quadro borrado pode dar um número errado.

Formatos: QR Code, Data Matrix, Aztec, PDF417, EAN, UPC, Code 128, Code 39, Code 93, Codabar, ITF e
DataBar.

## Por que "Puçá"?

Puçá é uma pequena rede de pescar camarão, usada na Amazônia. Você mergulha a rede e ela traz só o
que interessa. O app faz o mesmo com a câmera: passa pela cena e pega o código.

## Instalar

O Puçá ainda não está na Play Store nem na App Store. Por enquanto, é preciso compilar.

```sh
mise install
mise exec -- bun install
mise exec -- bun run android   # ou: bun run ios (precisa de um Mac)
mise exec -- bun run typecheck
mise exec -- bun test
```

APK de release: `cd android && ANDROID_HOME=~/Android/Sdk mise exec -- ./gradlew :app:assembleRelease`.
Hoje ele é assinado com a chave de debug; troque antes de publicar.

Feito com [NitroUI](https://nitro-ui.com).

## Partes

- `Modules/Scanner`: módulo nativo reutilizável, a view da câmera (`ScannerView`) e o que o app pede ao sistema (`Scanner`).
- `src/`: o app. `src/codes.ts` guarda as regras de leitura, com testes.
- `docs/decisoes.md`: o que foi escolhido e por quê.

## Estado

- Android: testado em emulador (API 35); instala e abre num Poco (Android 15).
- iOS: compila para aparelho e foi testado no simulador (iOS 27), que não tem câmera: só a leitura por imagem.
- Câmera física (foco, pouca luz, lanterna), nos dois sistemas: **ainda não testada**.
- Boleto de 44 dígitos: testado pela galeria; pela câmera, ainda não.

## Licença

[MIT](LICENSE).

Parte do módulo vem do `nitro-ui-camera` (MIT); a leitura no Android usa o `zxing-cpp` (Apache 2.0).
Veja `Modules/Scanner/NOTICE`.
