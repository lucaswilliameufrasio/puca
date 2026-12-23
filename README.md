# Puçá

Leitor de QR code e código de barras para Android e iOS, feito com [NitroUI](https://nitro-ui.com).
Abre direto na câmera, lê também de uma imagem da galeria e mostra o texto antes de qualquer ação.
Nenhum quadro ou resultado sai do aparelho, e não há conta, anúncio nem telemetria.

## Rodar

```sh
mise install
mise exec -- bun install
mise exec -- bun run android   # ou: bun run ios (precisa de um Mac)
mise exec -- bun run typecheck
mise exec -- bun test
```

APK de release: `cd android && ANDROID_HOME=~/Android/Sdk mise exec -- ./gradlew :app:assembleRelease`.
Hoje ele é assinado com a chave de debug; troque antes de publicar.

## Partes

- `Modules/Scanner`: módulo nativo reutilizável, a view da câmera (`ScannerView`) e o que o app pede ao sistema (`Scanner`).
- `src/`: o app. `src/codes.ts` guarda as regras de leitura, com testes.
- `docs/decisoes.md`: o que foi escolhido e por quê.

## Estado

- Android: testado em emulador (API 35); instala e abre num Poco (Android 15).
- iOS: compila para aparelho e foi testado no simulador (iOS 27), que não tem câmera: só a leitura por imagem.
- Câmera física (foco, pouca luz, lanterna), nos dois sistemas: **ainda não testada**.

## Licença de terceiros

Parte do módulo vem do `nitro-ui-camera` (MIT); a leitura no Android usa o `zxing-cpp` (Apache 2.0).
Veja `Modules/Scanner/NOTICE`.
