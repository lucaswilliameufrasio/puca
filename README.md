<img src="design/icon.svg" width="96" alt="">

# Puçá

**Puçá é um leitor de QR code e código de barras para Android e iOS.** Você abre, aponta a câmera
e vê o que está escrito no código. Daí escolhe: copiar, compartilhar ou abrir o link.

| Aponte | Confira antes de abrir | Leia código de barras |
|:---:|:---:|:---:|
| <img src="docs/prints/camera.png" width="250" alt="Câmera em tela cheia com um QR code dentro do quadro, a barra da pausa até a próxima leitura, o ajuste de brilho e os botões Galeria e Ler agora"> | <img src="docs/prints/link.png" width="250" alt="Resultado de um QR code: o endereço inteiro e os botões Abrir link, Copiar, Compartilhar e Ler outro"> | <img src="docs/prints/ean.png" width="250" alt="Resultado de um código de barras EAN-13: o número e os botões Copiar, Compartilhar e Ler outro"> |

<sub>Prints do app no emulador Android, com uma imagem de teste no lugar da câmera. O zoom e a lanterna só aparecem em aparelhos que os têm.</sub>

## Para que serve

- **Ver para onde um QR leva** antes de abrir o site.
- **Copiar o número de um produto ou boleto** sem digitar. No boleto, o Puçá mostra os 44 dígitos do código de barras, não a linha digitável.
- **Ler um código que já está no celular**, como um print ou uma foto recebida, pela galeria.
- **Escolher entre vários códigos** quando a imagem tem mais de um.
- **Ler um código pequeno ou uma tela brilhante**, com zoom e ajuste de brilho. Toque no código para focar nele, arraste para clarear ou escurecer e segure para travar.

## O que ele resolve

Ler um código é uma tarefa de segundos. Não deveria exigir cadastro, mostrar anúncio nem abrir um
site sem você ver o endereço. O Puçá faz só a leitura:

- **Nada sai do aparelho.** A imagem e o resultado são processados nele. Não há conta, anúncio nem telemetria.
- **Nenhum link abre sozinho.** O endereço aparece inteiro, e só `http` e `https` ganham o botão de abrir.
- **Só lê o que está no quadro.** Um código ao lado não entra por engano.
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
Esse APK usa a chave de debug e serve só para testar.

## Publicar

Siga o [passo a passo do mobile-release](https://github.com/lucaswilliameufrasio/mobile-release/blob/main/docs/first-release.md)
para gerar as chaves, cadastrar os secrets e enviar o primeiro build. No Puçá:

- O [release.toml](release.toml) usa `com.lucaswilliameufrasio.puca` nas duas plataformas e o scheme `NitroUI` no iOS.
- A [esteira Release](.github/workflows/release.yml) é manual. Escolha `signed` ou `internal` no formulário.
  Para Android, cadastre as chaves nesses ambientes; para iOS, use `signed-ios` e `internal-ios`,
  inclusive para a variável `MOBILE_RELEASE_IOS_TEAM_ID`. A chave do Google Play fica só em `internal`.
  Os quatro ambientes aceitam apenas `master` e exigem aprovação, sem bypass administrativo.
  Antes da aprovação, a [análise de segurança](https://github.com/lucaswilliameufrasio/mobile-release/blob/0642a23644ab62921fdcfa5bc2daec39a68deb16/docs/release-security.md)
  roda sem chaves de publicação. Confira Gitleaks, Zizmor, Semgrep e OSV no resumo da execução.
  Achados ou falhas bloqueiam a esteira. A revisão local com Cururu é opcional.
  Em **Review deployments**, compare o SHA com o relatório e confira as dependências e o ambiente antes de aprovar.
- Comece com `signed` e `android`. Baixe o AAB em **Artifacts → puca-android** para o primeiro envio manual.
  Os pacotes ficam disponíveis por sete dias a usuários autenticados do GitHub. O repositório é público.
- Use `internal` para o teste interno do Play ou TestFlight. Confira o commit em **Review deployments** antes de aprovar.
  No iOS, configure a variável `MOBILE_RELEASE_IOS_TEAM_ID` e confira a equipe do archive no Xcode.

Feito com [NitroUI](https://nitro-ui.com).

## Partes

- `Modules/Scanner`: módulo nativo reutilizável, a view da câmera (`ScannerView`) e o que o app pede ao sistema (`Scanner`).
- `src/`: o app. `src/codes.ts` guarda as regras de leitura, com testes.
- `docs/decisoes.md`: o que foi escolhido e por quê.

## Estado

- Leitura pela câmera testada num Poco (Android 15) e num iPhone 14, com códigos mostrados numa tela.
- Pausa entre leituras e ajuste manual de brilho: testados em aparelho.
- Correção automática de luz estourada, só no Android e com o brilho em "Auto": confirmada num Poco pelos valores da câmera.
- Quadro e "Ler agora": testados no emulador Android. Zoom em aparelho: **ainda não confirmado**.
- Foco preso com um toque e brilho por arraste: testados num Poco (Android 15). A trava com toque longo, só no emulador. No iPhone: **ainda não confirmados**.
- Assinatura no Android: APK e AAB gerados pelo `mobile-release` com uma chave descartável. Assinatura no iOS, envio às lojas e a esteira: **ainda não testados**.
- Boleto de 44 dígitos: lido num Poco, em tamanho real numa tela. Ampliado num monitor, não cabe no quadro e é preciso afastar o celular. Em papel: **ainda não testado**.
- Pouca luz e lanterna: **ainda não testadas**.

## Licença

[MIT](LICENSE).

Parte do módulo vem do `nitro-ui-camera` (MIT); a leitura no Android usa o `zxing-cpp` (Apache 2.0).
Veja `Modules/Scanner/NOTICE`.
