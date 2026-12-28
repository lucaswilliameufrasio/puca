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

- O identificador é `com.lucaswilliameufrasio.puca` nas duas plataformas e o scheme é `NitroUI` no iOS.
  O [release.toml](release.toml) continua disponível para execução local.
- A [esteira Release](.github/workflows/release.yml) é manual. Escolha `signed` ou `internal` no formulário.
  Ela separa instalação, build sem chaves, assinatura e envio em máquinas diferentes.
  Use a [tabela de credenciais da assinatura isolada](https://github.com/lucaswilliameufrasio/mobile-release/blob/main/docs/isolated-release.md).
  Coloque a keystore e as senhas apenas em `signed`; o JSON do Play, apenas em `internal`.
  Em `signed-ios`, configure o certificado `.p12`, a senha, o perfil de distribuição e a variável
  `MOBILE_RELEASE_IOS_TEAM_ID`. Guarde a chave de API da Apple e seus IDs apenas em `internal-ios`.
  Os quatro ambientes aceitam apenas `master` e exigem aprovação, sem bypass administrativo.
  Antes da aprovação, a [análise de segurança](https://github.com/lucaswilliameufrasio/mobile-release/blob/0642a23644ab62921fdcfa5bc2daec39a68deb16/docs/release-security.md)
  roda sem chaves de publicação. Confira Gitleaks, Zizmor, Semgrep e OSV no resumo da execução.
  Achados ou falhas bloqueiam a esteira. A revisão local com Cururu é opcional.
  A [verificação dos pacotes](https://github.com/lucaswilliameufrasio/mobile-release/blob/main/docs/build-integrity.md)
  compara dois builds com a mesma versão em runners distintos. No resumo, confira o SHA-256
  de cada pacote e o ID do artefato antes de assinar. Baixe `evidence-*` em até sete dias
  para consultar o inventário de dependências e o registro de origem.
  O Android compila sem rede, com uma cópia verificada das dependências Maven.
  No iOS, as revisões dos pacotes Swift ficam fixadas em `Package.resolved` e os scripts
  do NitroUI rodam sem conexões IP de saída. O Xcode ainda pode acessar a rede.
  Em **Review deployments**, compare o SHA com o relatório e confira as dependências e o ambiente antes de aprovar.
- Comece com `signed` e `android`. Baixe `app.aab` em **Artifacts → puca-android-1** (o sufixo
  indica a tentativa). O pacote `unsigned-*` é intermediário e não serve para envio.
  O repositório é público: usuários autenticados podem baixar os intermediários e os pacotes
  internos por um dia e os assinados de `signed` por sete dias.
- Use `internal` para o teste interno do Play ou TestFlight. Aprove primeiro a assinatura e depois
  o envio. Confira o commit e o artefato em cada etapa.

Feito com [NitroUI](https://nitro-ui.com).

## Partes

- `Modules/Scanner`: módulo nativo reutilizável, a view da câmera (`ScannerView`) e o que o app pede ao sistema (`Scanner`).
- `src/`: o app. `src/codes.ts` guarda as regras de leitura, com testes.
- `docs/decisoes.md`: o que foi escolhido e por quê.
- [Política de release](release-policy.json): permissões, componentes e bibliotecas esperados.
  Ao atualizar dependências, revise os hashes e a política antes de aprovar o commit.

## Estado

- Leitura pela câmera testada num Poco (Android 15) e num iPhone 14, com códigos mostrados numa tela.
- Pausa entre leituras e ajuste manual de brilho: testados em aparelho.
- Correção automática de luz estourada, só no Android e com o brilho em "Auto": confirmada num Poco pelos valores da câmera.
- Quadro e "Ler agora": testados no emulador Android. Zoom em aparelho: **ainda não confirmado**.
- Foco preso com um toque e brilho por arraste: testados num Poco (Android 15). A trava com toque longo, só no emulador. No iPhone: **ainda não confirmados**.
- Assinatura isolada: APK e AAB assinados e verificados com uma chave descartável. No Mac, o IPA foi
  empacotado e verificado com assinatura ad hoc local e identificador de teste. A assinatura de
  distribuição da Apple, o envio às lojas e a execução no GitHub ainda não foram testados.
- Boleto de 44 dígitos: lido num Poco, em tamanho real numa tela. Ampliado num monitor, não cabe no quadro e é preciso afastar o celular. Em papel: **ainda não testado**.
- Pouca luz e lanterna: **ainda não testadas**.

## Licença

[MIT](LICENSE).

Parte do módulo vem do `nitro-ui-camera` (MIT); a leitura no Android usa o `zxing-cpp` (Apache 2.0).
Veja `Modules/Scanner/NOTICE`.
