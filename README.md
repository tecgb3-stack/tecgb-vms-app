# App TEC-GB VMS (Android e iPhone)

App oficial do TEC-GB VMS para a Google Play Store e a Apple App Store, feita com Capacitor 8.
Abre o portal https://vmstecgb.com/cloud/ e junta funções do telemóvel:

- bloqueio da app com impressão digital ou Face ID (`app-native.js`, servido pela nuvem);
- ecrã próprio quando não há internet (`www/offline.html`);
- câmara do telemóvel para ler o código QR ao adicionar um local.

## Compilar

Não é preciso instalar nada: o GitHub compila sozinho a cada alteração (separador **Actions**).

- **App Android (Play Store)**: gera o ficheiro `.aab` para a Play Store e um `.apk` para instalar num telemóvel de teste.
  Segredos necessários: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- **App iPhone (App Store)**: sem conta Apple só confirma que compila; com os segredos `ASC_KEY_ID`, `ASC_ISSUER_ID`,
  `ASC_KEY_P8` e `APPLE_TEAM_ID` assina e envia para o App Store Connect (TestFlight).

A versão mostrada nas lojas vem da variável `VERSION_NAME` (Settings › Secrets and variables › Actions › Variables);
o número interno sobe sozinho a cada compilação.

## Mudar ícone ou ecrã de arranque

Troque `resources/icon-only.png` (1024×1024, sem transparência) e `resources/splash.png`, e corra `npm run assets`.

## Ficheiros da nuvem ligados a esta app

- `vms/cloud/public/app-native.js` (e cópias em `vms/cloud/vms-ui/` e `vms/backend/public/`)
- `vms/cloud/public/privacidade.html` → https://vmstecgb.com/cloud/privacidade.html
