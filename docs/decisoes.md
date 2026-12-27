# Decisões

## Módulo próprio de leitura (2026-12-22)

O `nitro-ui-camera` 0.1.0 oferece prévia, foto e permissão, mas declara não ler códigos nem controlar a lanterna.
Usamos trechos dele (MIT) e escrevemos o resto. Se ele ganhar leitura, reavaliar.

## Motor de leitura

- **Android: CameraX + zxing-cpp.** É o mesmo motor do leitor web, roda no aparelho e não depende do Google Play Services. ML Kit foi descartado por enviar telemetria ao Google. A versão fica em 3.1.x: a 3.2 exige `compileSdk` 37 e o NitroUI 0.7 usa 36.
- **iOS: AVFoundation ao vivo e Vision para imagens.** Já vêm no sistema. Uma diferença conhecida: o iOS informa UPC-A como EAN-13 com um zero à esquerda.

## Regras de leitura

- Código linear só vale se dois quadros seguidos com leitura concordarem. ITF e Codabar não têm dígito verificador obrigatório, e um quadro borrado pode dar um número errado.
- Só é lido o código que está inteiro dentro do quadro, com 12 pontos de folga em volta (2026-12-23). Antes valia a tela toda, e no teste em aparelho isso pareceu defeito.
- Depois de fechar um resultado, a leitura automática espera 2 s, com uma barra mostrando o tempo. "Ler agora" pula a espera. Antes o mesmo código só voltava depois de sair da câmera por 1,5 s, sem nada na tela explicando.
- No Android, o recorte do quadro também é lido na metade do tamanho: o zxing-cpp falhava com um EAN nítido em um tamanho exato e lia em outros.
- Link nunca abre sozinho, e só `http` e `https` ganham o botão. O endereço aparece inteiro.

## Controles da câmera (2026-12-23)

Pedidos depois do primeiro teste em aparelho: o Poco estourava a luz e o boleto precisava de aproximação.

- A luz é medida no centro do quadro, não na cena inteira. É o que evita uma tela acesa sair branca num ambiente escuro.
- No Android, o app também conta os pontos estourados dentro do quadro e baixa a exposição até 3 pontos, porque o Poco seguia estourando com a medição da câmera. Mexer no brilho congela esse ajuste e soma a ele; por isso o valor 0 aparece como "Auto" (2026-12-27).
- No Android, a medição no quadro é pedida de novo quando chega a primeira imagem e na volta ao app. O CameraX descarta o pedido feito com a câmera parada, e no Poco ela nunca valia.
- O quadro ocupa quase a tela toda: um boleto só cabe, com barras largas o bastante, ao longo do lado maior. A análise no Android usa 16:9 e até 2560x1440.
- O brilho vai de −4 a +4 e usa a compensação de exposição da câmera: toda a faixa no Android, 3 pontos para cada lado no iOS.
- O zoom vai até 8×, por pinça ou botões. 1× é a lente principal.
- "Ler agora" foca e mede a luz no meio do quadro por 3 s.

## Área presa (2026-12-25)

Tocar focava por 3 s e voltava sozinho, sem nada na tela mostrando. Agora segue os gestos da câmera do iPhone, trazidos do Pocket Go.

- Tocar prende o foco e a luz naquele ponto até a câmera apontar para outra cena. O toque longo prende até outro toque. Com uma área presa, "Ler agora" foca nela.
- O iOS avisa quando a cena muda. No Android, o app compara a luz numa grade de 8×8, sem contar mudanças de brilho iguais na imagem toda.
- Arrastar muda o mesmo brilho dos botões, mas só enquanto a área está presa. Depois volta ao valor escolhido nos botões, para o próximo código não sair escuro.
- O quadrado e o sol são amarelos, como no iPhone. É a única cor fora do preto e branco, e só aparece com uma área presa.

## Visual

Direção "Câmera cheia", escolhida pelo usuário a partir das telas de leitura do Telegram e do Phantom: câmera em tela cheia, preto e branco, moldura fina, galeria e lanterna ao alcance do polegar, resultado numa folha.

## App de portaria

O módulo pode servir a um app de portaria, mas o leitor atual dele em Flutter só sai depois de provado na portaria: pouca luz, tela com brilho baixo e leitura rápida em sequência.
