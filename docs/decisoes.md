# Decisões

## Módulo próprio de leitura (2026-12-22)

O `nitro-ui-camera` 0.1.0 oferece prévia, foto e permissão, mas declara não ler códigos nem controlar a lanterna.
Usamos trechos dele (MIT) e escrevemos o resto. Se ele ganhar leitura, reavaliar.

## Motor de leitura

- **Android: CameraX + zxing-cpp.** É o mesmo motor do leitor web, roda no aparelho e não depende do Google Play Services. ML Kit foi descartado por enviar telemetria ao Google. A versão fica em 3.1.x: a 3.2 exige `compileSdk` 37 e o NitroUI 0.7 usa 36.
- **iOS: AVFoundation ao vivo e Vision para imagens.** Já vêm no sistema. Uma diferença conhecida: o iOS informa UPC-A como EAN-13 com um zero à esquerda.

## Regras de leitura

- Código linear só vale se dois quadros seguidos com leitura concordarem. ITF e Codabar não têm dígito verificador obrigatório, e um quadro borrado pode dar um número errado.
- Só é lido o que aparece na tela; o corte lateral da prévia fica de fora.
- Um código fechado não reabre enquanto continuar na frente da câmera (1,5 s fora do quadro libera).
- Link nunca abre sozinho, e só `http` e `https` ganham o botão. O endereço aparece inteiro.

## Visual

Direção "Câmera cheia", escolhida pelo usuário a partir das telas de leitura do Telegram e do Phantom: câmera em tela cheia, preto e branco, moldura fina, galeria e lanterna ao alcance do polegar, resultado numa folha.

## App de portaria

O módulo pode servir a um app de portaria, mas o leitor atual dele em Flutter só sai depois de provado na portaria: pouca luz, tela com brilho baixo e leitura rápida em sequência.
