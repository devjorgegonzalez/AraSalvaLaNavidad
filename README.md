# 🎄 Ara Salvando La Navidad

Minijuego arcade 2D en estilo **pixel art 16-bit (Metal Slug / Neo Geo 1996)** desarrollado con **Phaser 3 + TypeScript + Vite**, protagonizado por **Aracelis ("Ara")** recorriendo Venezuela para rescatar la Navidad de los **Capibaras Malvados**.

## 🇻🇪 Niveles

1. **Nivel 1 — Playas Navideñas (Los Roques / Margarita)**: Run & Gun en la costa con pistola de agua, ametralladora de agua `[W]`, lanza globos de agua `[B]`, hallacas, pan de jamón, duendes rescatables y el jefe **Capitán Capibara** en su peñero pirata blindado.
2. **Nivel 2 — Caracas & El Ávila Iluminado**: Noche navideña bajo la Cruz del Ávila enfrentando capibaras en patineta, helicópteros y al jefe tanque **Mech-Chigüire**.
3. **Nivel 3 — Cielos de La Gran Sabana y Salto Ángel**: Shoot 'em up aéreo en el trineo cohete (`SL SLEIGH`) disparando regalos navideños contra biplanos, helicópteros y la fortaleza aérea del **Gran Rey Capibara**.

## 🎮 Controles

| Acción | Teclado (PC) |
| :--- | :--- |
| Mover / Apuntar arriba / Agacharse | Flechas o `W A S D` |
| Disparar agua / regalos | `Z` o `J` |
| Saltar | `X`, `K` o `Espacio` |
| Globo de agua / Mega-Regalo | `C`, `L` o `Shift` |
| Pausa | `P` o `Esc` |

También incluye soporte automático para **Gamepad** y controles táctiles en pantalla (`🎮 PAD`) para móvil y tablet.

## 🚀 Despliegue con Docker

```bash
docker compose up -d --build
```

El juego quedará disponible en **http://localhost:10110**.

## 🛠️ Desarrollo local

```bash
npm install
npm run dev
```

Para personalizar la dedicatoria de la pantalla final, edita `src/config/dedication.ts`.
