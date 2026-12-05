// Pictures for real recipes. Rule: a picture must be RIGHT or neutral. When we have no correct drawing for an
// ingredient it gets a plain bowl, never a wrong drawing (no yoghurt tub for eggs).
import { FORM_KIND, SAVOURY_CAKE, sweetCover, sweetKind, sweetSymbol } from './sweets.js'
const G = 'stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"'
const S3 = 'stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'
const SH = '<ellipse cx="100" cy="176" rx="70" ry="9" fill="#000" opacity=".13" stroke="none"/>'
const STEAM = '<g fill="none" stroke="var(--ink)" stroke-width="3.4" stroke-linecap="round" opacity=".38"><path d="M76 52C68 42 84 34 76 22"/><path d="M100 46C92 36 108 28 100 16"/><path d="M124 52C116 42 132 34 124 22"/></g>'
const bowl = (band = '#7d9bc4') => `<path d="M14 92C14 148 52 176 100 176C148 176 186 148 186 92Z" fill="#efe6d6"/><path d="M18 114C42 138 158 138 182 114" fill="none" stroke="${band}" stroke-width="6"/><ellipse cx="100" cy="92" rx="86" ry="28" fill="#f7f1e4"/>`

/** Extra drawings the real app needs on top of the preview's sprite. */
export const EXTRA_SYMBOLS = `
<symbol id="i-corn" viewBox="0 0 64 64"><g ${G}><path d="M32 6C42 6 46 18 46 32C46 46 40 58 32 58C24 58 18 46 18 32C18 18 22 6 32 6Z" fill="#f2c230"/><path d="M24 16H40M21 26H43M20 36H44M22 46H42M32 8V56" fill="none" opacity=".5"/><path d="M18 40C10 44 10 56 22 60C20 52 24 46 30 44M46 40C54 44 54 56 42 60C44 52 40 46 34 44" fill="#5fa04e"/></g></symbol>
<symbol id="i-cheese" viewBox="0 0 64 64"><g ${G}><path d="M6 44L44 18L58 30V48L6 48Z" fill="#f2c230"/><path d="M6 44H58" fill="none"/><circle cx="24" cy="42" r="3" fill="#fffaf0"/><circle cx="40" cy="36" r="2.5" fill="#fffaf0"/><circle cx="50" cy="42" r="2" fill="#fffaf0"/></g></symbol>
<symbol id="i-bread" viewBox="0 0 64 64"><g ${G}><path d="M12 54V28C4 26 4 10 18 10H46C60 10 60 26 52 28V54Z" fill="#e9b45a"/><path d="M17 50V26C11 24 11 15 19 15H45C53 15 53 24 47 26V50Z" fill="#fbf3df"/></g></symbol>
<symbol id="d-burger" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="152" rx="90" ry="24" fill="#fff"/><ellipse cx="100" cy="152" rx="72" ry="16" fill="#fbfaf8" stroke="#7d9bc4"/><path d="M44 128H156C156 146 140 150 100 150C60 150 44 146 44 128Z" fill="#e9b45a"/><rect x="40" y="110" width="120" height="20" rx="9" fill="#5a3420"/><path d="M44 112L60 124L74 112L90 126L104 112L120 124L134 112L150 124L158 112Z" fill="#f2c230"/><rect x="46" y="102" width="108" height="9" rx="3" fill="#d9452b"/><path d="M38 102C46 92 54 108 64 98C74 90 82 106 94 98C104 90 112 106 124 98C134 90 144 106 162 100L160 106H40Z" fill="#5fa04e"/><path d="M40 98C40 54 160 54 160 98Z" fill="#e9b45a"/><g fill="#fffaf0" stroke-width="1.6"><ellipse cx="78" cy="72" rx="4" ry="2" transform="rotate(-20 78 72)"/><ellipse cx="100" cy="66" rx="4" ry="2"/><ellipse cx="122" cy="74" rx="4" ry="2" transform="rotate(20 122 74)"/><ellipse cx="92" cy="84" rx="4" ry="2" transform="rotate(10 92 84)"/><ellipse cx="114" cy="86" rx="4" ry="2" transform="rotate(-10 114 86)"/></g></g></symbol>
<symbol id="d-pizza" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="166" rx="86" ry="10" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="122" rx="88" ry="44" fill="#e9b45a"/><ellipse cx="100" cy="120" rx="74" ry="35" fill="#d9452b"/><g fill="#f6d27a" stroke="none"><ellipse cx="76" cy="112" rx="14" ry="7"/><ellipse cx="118" cy="104" rx="16" ry="7"/><ellipse cx="128" cy="130" rx="14" ry="7"/><ellipse cx="88" cy="134" rx="15" ry="7"/></g><g fill="#5fa04e" stroke-width="2"><path d="M60 122a6 4 0 1 0 12 0a6 4 0 1 0-12 0Z"/><path d="M104 120a6 4 0 1 0 12 0a6 4 0 1 0-12 0Z"/><path d="M134 112a6 4 0 1 0 12 0a6 4 0 1 0-12 0Z"/></g><g fill="#2b2522" stroke="none"><circle cx="96" cy="102" r="3"/><circle cx="142" cy="128" r="3"/><circle cx="70" cy="138" r="3"/><circle cx="112" cy="140" r="3"/></g><path d="M100 120L100 86M100 120L166 128M100 120L48 146" fill="none" stroke-width="2.4" opacity=".7"/></g></symbol>
<symbol id="d-wrap" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="152" rx="90" ry="24" fill="#fff"/><ellipse cx="100" cy="152" rx="72" ry="16" fill="#fbfaf8" stroke="#7d9bc4"/><g transform="rotate(-12 90 120)"><rect x="34" y="100" width="112" height="40" rx="20" fill="#f6e6c2"/><path d="M60 104L66 136M84 102L90 138M108 102L114 138" fill="none" stroke="var(--ink)" stroke-width="2.6" opacity=".4"/><ellipse cx="146" cy="120" rx="13" ry="20" fill="#fbf3df"/><ellipse cx="146" cy="120" rx="8" ry="13" fill="#5fa04e"/><circle cx="144" cy="114" r="3" fill="#d9452b" stroke-width="1.6"/><circle cx="148" cy="126" r="3" fill="#f2c230" stroke-width="1.6"/></g><g transform="rotate(14 120 96)"><rect x="70" y="76" width="104" height="36" rx="18" fill="#f6e6c2"/><path d="M96 80L101 108M120 78L125 110M144 78L149 110" fill="none" stroke="var(--ink)" stroke-width="2.6" opacity=".4"/><ellipse cx="174" cy="94" rx="12" ry="18" fill="#fbf3df"/><ellipse cx="174" cy="94" rx="7" ry="12" fill="#5fa04e"/><circle cx="172" cy="90" r="3" fill="#d9452b" stroke-width="1.6"/></g></g></symbol>
<symbol id="d-roti" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="152" rx="90" ry="24" fill="#fff"/><ellipse cx="100" cy="152" rx="72" ry="16" fill="#fbfaf8" stroke="#7d9bc4"/><ellipse cx="100" cy="140" rx="74" ry="22" fill="#f1d49a"/><ellipse cx="100" cy="130" rx="74" ry="22" fill="#f1d49a"/><ellipse cx="100" cy="120" rx="74" ry="22" fill="#f4dca8"/><g fill="#6a3a22" stroke="none" opacity=".75"><ellipse cx="70" cy="116" rx="6" ry="3"/><ellipse cx="96" cy="110" rx="4" ry="2"/><ellipse cx="120" cy="122" rx="7" ry="3"/><ellipse cx="136" cy="112" rx="4" ry="2"/><ellipse cx="88" cy="128" rx="5" ry="2.4"/><ellipse cx="110" cy="132" rx="3" ry="1.6"/></g><path d="M100 120L174 120A74 22 0 0 1 100 142Z" fill="#e9c27c"/></g></symbol>
<symbol id="d-pasta" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="152" rx="90" ry="24" fill="#fff"/><ellipse cx="100" cy="152" rx="72" ry="16" fill="#fbfaf8" stroke="#7d9bc4"/><path d="M40 138C40 104 70 92 100 92C130 92 160 104 160 138C140 152 60 152 40 138Z" fill="#f2c230"/><g fill="none" stroke="var(--ink)" stroke-width="2.2" opacity=".55"><path d="M52 132C64 112 80 140 94 118C106 100 118 136 132 116C140 106 148 120 150 128"/><path d="M58 120C70 104 86 126 100 108C112 96 126 122 142 110"/><path d="M60 140C76 128 92 146 108 130C120 120 134 140 148 134"/></g><path d="M78 110C86 96 116 96 122 110C116 122 86 124 78 110Z" fill="#d9452b"/><path d="M104 98C110 88 122 90 124 98C118 104 110 104 104 98Z" fill="#5fa04e" stroke-width="2.2"/><path d="M84 104C82 94 92 90 98 96C94 102 90 104 84 104Z" fill="#5fa04e" stroke-width="2.2"/></g></symbol>
<symbol id="d-idli" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="152" rx="90" ry="24" fill="#fff"/><ellipse cx="100" cy="152" rx="72" ry="16" fill="#fbfaf8" stroke="#7d9bc4"/><path d="M30 140C30 120 44 112 62 112C80 112 94 120 94 140C80 148 44 148 30 140Z" fill="#fbf8f0"/><path d="M84 132C84 110 100 102 118 102C136 102 150 110 150 132C136 140 98 140 84 132Z" fill="#fbf8f0"/><path d="M58 154C58 136 72 128 88 128C104 128 118 136 118 154C104 160 72 160 58 154Z" fill="#fbf8f0"/><ellipse cx="150" cy="146" rx="22" ry="11" fill="#efe6d6"/><ellipse cx="150" cy="144" rx="17" ry="7" fill="#5fa04e"/></g></symbol>
<symbol id="d-fritters" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="152" rx="90" ry="24" fill="#fff"/><ellipse cx="100" cy="152" rx="72" ry="16" fill="#fbfaf8" stroke="#7d9bc4"/><ellipse cx="66" cy="132" rx="30" ry="15" fill="#e9b45a"/><ellipse cx="132" cy="130" rx="30" ry="15" fill="#e9b45a"/><ellipse cx="100" cy="146" rx="30" ry="15" fill="#e9b45a"/><ellipse cx="100" cy="112" rx="28" ry="14" fill="#e9b45a"/><g fill="#6a3a22" stroke="none" opacity=".6"><circle cx="56" cy="128" r="2"/><circle cx="72" cy="136" r="2.4"/><circle cx="124" cy="126" r="2"/><circle cx="140" cy="134" r="2.4"/><circle cx="92" cy="142" r="2.2"/><circle cx="108" cy="150" r="2"/><circle cx="92" cy="108" r="2"/><circle cx="110" cy="116" r="2.4"/></g><g fill="#5fa04e" stroke="none"><ellipse cx="62" cy="126" rx="3.4" ry="1.6" transform="rotate(-20 62 126)"/><ellipse cx="136" cy="126" rx="3.4" ry="1.6" transform="rotate(25 136 126)"/><ellipse cx="104" cy="142" rx="3.4" ry="1.6"/><ellipse cx="98" cy="110" rx="3.4" ry="1.6" transform="rotate(-30 98 110)"/></g><ellipse cx="160" cy="160" rx="18" ry="8" fill="#efe6d6"/><ellipse cx="160" cy="158" rx="13" ry="5" fill="#5fa04e"/></g></symbol>
<symbol id="d-samosa" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="152" rx="90" ry="24" fill="#fff"/><ellipse cx="100" cy="152" rx="72" ry="16" fill="#fbfaf8" stroke="#7d9bc4"/><path d="M36 146L78 74L112 146Z" fill="#e9b45a"/><path d="M78 74L112 146L124 136Z" fill="#d9a441"/><path d="M90 150L130 82L166 150Z" fill="#e9b45a"/><path d="M130 82L166 150L176 140Z" fill="#d9a441"/><path d="M48 140L56 128M64 142L70 130M104 144L110 132M120 146L126 134M140 146L146 134" fill="none" stroke-width="2.4" opacity=".6"/><ellipse cx="60" cy="160" rx="18" ry="8" fill="#efe6d6"/><ellipse cx="60" cy="158" rx="13" ry="5" fill="#5fa04e"/></g></symbol>
<symbol id="i-fish" viewBox="0 0 64 64"><g ${G}><path d="M6 32C14 18 38 16 50 30L60 20V44L50 34C38 48 14 46 6 32Z" fill="#9fb8c8"/><circle cx="18" cy="30" r="2.4" fill="var(--ink)" stroke="none"/><path d="M28 24C31 29 31 35 28 40" fill="none"/></g></symbol>
<symbol id="i-garlic" viewBox="0 0 64 64"><g ${G}><path d="M32 8C33 16 46 22 48 36C50 50 40 56 32 56C24 56 14 50 16 36C18 22 31 16 32 8Z" fill="#f6eff4"/><path d="M32 18C26 28 24 42 28 54M32 18C38 28 40 42 36 54" fill="none" opacity=".55"/></g></symbol>
<symbol id="i-ginger" viewBox="0 0 64 64"><g ${G}><path d="M8 38C8 28 18 26 22 30C24 22 34 20 36 28C40 22 52 24 52 32C58 34 58 44 50 46C44 50 34 48 30 44C24 50 10 48 8 38Z" fill="#e2bd7a"/><path d="M22 34L26 40M36 32L38 38" fill="none" opacity=".5"/></g></symbol>
<symbol id="i-nut" viewBox="0 0 64 64"><g ${G}><path d="M14 40C10 26 22 14 34 18C30 26 34 34 42 36C38 46 20 50 14 40Z" fill="#e9cf9c"/><path d="M34 52C30 42 40 32 50 36C48 42 50 46 54 48C50 56 38 58 34 52Z" fill="#e3c48c"/></g></symbol>
<symbol id="i-coconut" viewBox="0 0 64 64"><g ${G}><circle cx="32" cy="34" r="22" fill="#8a5a3a"/><path d="M14 34A18 14 0 0 0 50 34Z" fill="#fffdf6"/><circle cx="26" cy="22" r="2" fill="var(--ink)" stroke="none"/><circle cx="34" cy="20" r="2" fill="var(--ink)" stroke="none"/></g></symbol>
<symbol id="d-curry" viewBox="0 0 200 200"><g ${S3}>${SH}${bowl('#c97a5a')}<ellipse cx="100" cy="94" rx="74" ry="21" fill="#c9562a"/><g fill="#e2874e" stroke-width="2.4"><path d="M58 92q10-10 22 0q-10 8-22 0Z"/><path d="M96 100q12-10 24 0q-12 8-24 0Z"/><path d="M118 84q10-8 20 0q-10 7-20 0Z"/><path d="M76 82q9-7 18 0q-9 6-18 0Z"/></g><g fill="#f3a35c" stroke="none"><circle cx="48" cy="96" r="3"/><circle cx="150" cy="100" r="3.4"/><circle cx="132" cy="106" r="2.6"/></g><g fill="#4fa04a" stroke-width="2"><ellipse cx="86" cy="96" rx="6" ry="3" transform="rotate(-30 86 96)"/><ellipse cx="124" cy="96" rx="6" ry="3" transform="rotate(25 124 96)"/></g>${STEAM}</g></symbol>
<symbol id="d-dal" viewBox="0 0 200 200"><g ${S3}>${SH}${bowl('#d9a441')}<ellipse cx="100" cy="94" rx="74" ry="21" fill="#e8b23c"/><path d="M50 96C70 86 86 104 104 94C122 86 136 100 154 92" fill="none" stroke="#f6d27a" stroke-width="4"/><g fill="#7a3a1f" stroke="none"><circle cx="80" cy="90" r="2.6"/><circle cx="112" cy="98" r="2.6"/><circle cx="128" cy="88" r="2.2"/><circle cx="66" cy="100" r="2.2"/></g><g fill="#3f8f3a" stroke-width="2"><path d="M92 84q8-4 14 2q-8 4-14-2Z"/><path d="M120 104q8-4 14 2q-8 4-14-2Z"/></g>${STEAM}</g></symbol>
<symbol id="d-dessert" viewBox="0 0 200 200"><g ${S3}>${SH}${bowl('#c97a8a')}<ellipse cx="100" cy="94" rx="74" ry="21" fill="#f6ead0"/><g fill="#7ec46a" stroke="none"><rect x="80" y="86" width="7" height="3" transform="rotate(20 83 87)"/><rect x="112" y="96" width="7" height="3" transform="rotate(-20 115 97)"/><rect x="128" y="86" width="7" height="3" transform="rotate(35 131 87)"/></g><g fill="#e2a24a" stroke-width="2"><ellipse cx="96" cy="92" rx="7" ry="4"/><ellipse cx="66" cy="98" rx="6" ry="3.4"/><ellipse cx="140" cy="100" rx="6" ry="3.4"/></g><ellipse cx="108" cy="104" rx="8" ry="4.4" fill="#e86f92" stroke-width="2" transform="rotate(-20 108 104)"/></g></symbol>
<symbol id="d-skewers" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="150" rx="90" ry="25" fill="#fff"/><ellipse cx="100" cy="150" rx="72" ry="17" fill="#fbfaf8" stroke="#7d9bc4"/><g transform="rotate(-8 100 132)"><path d="M22 132H180" stroke="var(--ink)" stroke-width="3.4"/><rect x="46" y="120" width="23" height="24" rx="6" fill="#e39b3c"/><rect x="73" y="120" width="23" height="24" rx="6" fill="#5fa04e"/><rect x="100" y="120" width="23" height="24" rx="6" fill="#e39b3c"/><rect x="127" y="120" width="23" height="24" rx="6" fill="#d9452b"/><rect x="154" y="120" width="23" height="24" rx="6" fill="#e39b3c"/><path d="M70 121V143" stroke="#e8d9c4" stroke-width="3.2"/><path d="M97 121V143" stroke="#e8d9c4" stroke-width="3.2"/><path d="M124 121V143" stroke="#e8d9c4" stroke-width="3.2"/></g><g transform="rotate(-16 100 104)"><path d="M22 104H180" stroke="var(--ink)" stroke-width="3.4"/><rect x="46" y="92" width="23" height="24" rx="6" fill="#e39b3c"/><rect x="73" y="92" width="23" height="24" rx="6" fill="#d9452b"/><rect x="100" y="92" width="23" height="24" rx="6" fill="#e39b3c"/><rect x="127" y="92" width="23" height="24" rx="6" fill="#5fa04e"/><rect x="154" y="92" width="23" height="24" rx="6" fill="#e39b3c"/><path d="M70 93V115" stroke="#e8d9c4" stroke-width="3.2"/><path d="M97 93V115" stroke="#e8d9c4" stroke-width="3.2"/><path d="M124 93V115" stroke="#e8d9c4" stroke-width="3.2"/></g>${STEAM}</g></symbol>
<symbol id="d-tacos" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="150" rx="90" ry="25" fill="#fff"/><ellipse cx="100" cy="150" rx="72" ry="17" fill="#fbfaf8" stroke="#7d9bc4"/><path d="M28 146A48 48 0 0 1 124 146Z" fill="#e9b45a"/><circle cx="34.4" cy="135.3" r="7" fill="#5fa04e" stroke-width="2"/><circle cx="40.1" cy="122.4" r="5" fill="#d9452b" stroke-width="2"/><circle cx="49.6" cy="112.0" r="7" fill="#5fa04e" stroke-width="2"/><circle cx="62.1" cy="105.3" r="5" fill="#e39b3c" stroke-width="2"/><circle cx="76.0" cy="103.0" r="7" fill="#5fa04e" stroke-width="2"/><circle cx="89.9" cy="105.3" r="5" fill="#d9452b" stroke-width="2"/><circle cx="102.4" cy="112.0" r="7" fill="#5fa04e" stroke-width="2"/><circle cx="111.9" cy="122.4" r="5" fill="#e39b3c" stroke-width="2"/><circle cx="117.6" cy="135.3" r="7" fill="#5fa04e" stroke-width="2"/><path d="M35 146A41 41 0 0 1 117 146Z" fill="#f2c230"/><path d="M48 140A26 26 0 0 1 80 116" fill="none" stroke="#f8dc7a" stroke-width="4" opacity=".9"/><path d="M84 152A44 44 0 0 1 172 152Z" fill="#e9b45a"/><circle cx="90.2" cy="142.3" r="7" fill="#5fa04e" stroke-width="2"/><circle cx="95.4" cy="130.6" r="5" fill="#d9452b" stroke-width="2"/><circle cx="104.1" cy="121.2" r="7" fill="#5fa04e" stroke-width="2"/><circle cx="115.4" cy="115.1" r="5" fill="#e39b3c" stroke-width="2"/><circle cx="128.0" cy="113.0" r="7" fill="#5fa04e" stroke-width="2"/><circle cx="140.6" cy="115.1" r="5" fill="#d9452b" stroke-width="2"/><circle cx="151.9" cy="121.2" r="7" fill="#5fa04e" stroke-width="2"/><circle cx="160.6" cy="130.6" r="5" fill="#e39b3c" stroke-width="2"/><circle cx="165.8" cy="142.3" r="7" fill="#5fa04e" stroke-width="2"/><path d="M91 152A37 37 0 0 1 165 152Z" fill="#f2c230"/><path d="M104 146A22 22 0 0 1 132 126" fill="none" stroke="#f8dc7a" stroke-width="4" opacity=".9"/></g></symbol>
<symbol id="d-noodles" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="178" rx="70" ry="8" fill="#000" opacity=".13" stroke="none"/><path d="M150 26L114 102M172 38L124 106" stroke="var(--ink)" stroke-width="3.4"/><path d="M36 108C40 70 160 70 164 108Z" fill="#f2c230"/><g fill="none" stroke="#c98a1e" stroke-width="2.6"><path d="M50 98c8-7 15 7 23 0s15 7 23 0 15 7 23 0 15 7 23 0 8 4 12 0"/><path d="M58 88c8-7 15 7 23 0s15 7 23 0 15 7 23 0 10 5 14 0"/><path d="M72 79c8-6 14 6 22 0s14 6 22 0 10 4 14 0"/></g><g stroke-width="2"><circle cx="76" cy="92" r="5" fill="#5fa04e"/><circle cx="124" cy="84" r="5" fill="#5fa04e"/><rect x="96" y="96" width="10" height="7" rx="2" fill="#d9452b"/><rect x="138" y="96" width="10" height="7" rx="2" fill="#d9452b"/></g><path d="M30 106H170C166 150 138 172 100 172C62 172 34 150 30 106Z" fill="#fff"/><path d="M38 124C60 132 140 132 162 124" fill="none" stroke="#7d9bc4" stroke-width="3"/>${STEAM}</g></symbol>
<symbol id="d-plate" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="146" rx="90" ry="26" fill="#fff"/><ellipse cx="100" cy="146" rx="72" ry="18" fill="#fbfaf8" stroke="#7d9bc4"/><path d="M50 142C52 116 74 100 100 98C126 100 148 116 150 142C126 156 74 156 50 142Z" fill="#e9b45a"/><path d="M66 132C80 120 112 116 134 128" fill="none" stroke="#f6d38a" stroke-width="4" opacity=".85"/><g fill="#4fa04a" stroke-width="2"><ellipse cx="92" cy="112" rx="6" ry="3" transform="rotate(-30 92 112)"/><ellipse cx="112" cy="118" rx="6" ry="3" transform="rotate(25 112 118)"/></g>${STEAM}</g></symbol>
`

// first matching rule wins: [pattern on the lowercased ingredient name, drawing spec 'id' or 'id|#colour']
const RULES = [
  [/kashmiri|chil+i powder|chili powder|red chil+i powder|cayenne|paprika|lal mirch powder/, 'i-powder|#d8412f'],
  [/turmeric|haldi|pasupu|manjal/, 'i-powder|#f0b81c'],
  [/coriander powder|dhania powder|dhaniya powder/, 'i-powder|#b99a4a'],
  [/garam masala|masala|curry powder|sambar powder|rasam powder|spice mix|bisi bele/, 'i-powder|#8a5a2e'],
  [/kasuri methi|dried fenugreek/, 'i-powder|#8aa04f'],
  [/pepper powder|black pepper|peppercorn/, 'i-seeds|#3b2f2a'],
  [/mustard/, 'i-seeds|#3b2f2a'],
  [/cumin|jeera|jeelakarra|shahi|caraway|fennel|saunf|fenugreek|methi seed|ajwain|sesame|poppy|nigella|kalonji|seeds?\b/, 'i-seeds|#8a6a3a'],
  [/urad|toor|tuvar|arhar|moong|masoor|chana dal|lentil|\bdal\b|gram/, 'i-seeds|#e2b04a'],
  [/dried red chil|red chil+i(es)?\b|byadgi|guntur/, 'i-chilli|#c8342a'],
  [/green chil+i|chil+ies|chil+i\b|mirch/, 'i-chilli'],
  [/ginger.?garlic|garlic.?ginger|paste/, 'i-jar|#d9d19a'],
  [/garlic|lahsun|vellulli|veluthulli|poondu/, 'i-garlic'],
  [/cardamom|elaichi|elachi|yelakki/, 'i-cardamom'],
  [/clove|laung|lavang/, 'i-clove'],
  [/cinnamon|dalchini/, 'i-cinn'],
  [/curry lea|karivepaku|kariveppila|kadi patta/, 'i-bay|#3f8f3a'],
  [/bay lea|tej ?patta|biryani lea/, 'i-bay'],
  [/coriander lea|cilantro|kothimeera|kothamalli|dhania lea|coriander$/, 'i-leaf'],
  [/mint|pudina/, 'i-mint'],
  [/spinach|palak|greens/, 'i-spinach'],
  [/saffron|kesar|kumkuma/, 'i-saffron'],
  [/ginger|adrak|allam|inji/, 'i-ginger'],
  [/tamarind|imli|chintapandu|puli/, 'i-jar|#7a4a2a'],
  [/eggplant|brinjal|baingan|vankaya|kathirikkai|aubergine/, 'i-bowl'], // no correct drawing yet: neutral, never the egg
  [/nutmeg|jaiphal|\bmace\b|javitri|star anise|asafoetida|\bhing\b/, 'i-bowl'],
  [/chickpea|kabuli|rajma|kidney bean|\bbeans?\b/, 'i-seeds|#c9a06a'],
  [/chicken|mutton|lamb|goat|meat|keema|beef|pork/, 'i-chicken'],
  [/fish|prawn|shrimp|meen|chepa|machli|seafood/, 'i-fish'],
  [/egg/, 'i-eggs'],
  [/rice|basmati|poha|biyyam|akki|arisi/, 'i-rice'],
  [/onion|shallot|pyaz|ulli|ullipaya|vengayam/, 'i-onion'],
  [/tomato|tamatar|thakkali/, 'i-tomato'],
  [/potato|aloo|bangala/, 'i-potato'],
  [/paneer/, 'i-paneer'],
  [/cheese|cheddar|mozzarella|parmesan/, 'i-cheese'],
  [/corn ?(flour|starch|meal)|makki ka atta/, 'i-flour'],
  [/\bcorn\b|sweetcorn|bhutta/, 'i-corn'],
  [/bread|\bbun\b|\bbuns\b|pav\b|toast|tortilla|pita/, 'i-bread'],
  [/yog|curd|dahi|perugu|thayir/, 'i-yogurt'],
  [/cream|malai/, 'i-cream'],
  [/milk powder/, 'i-powder|#f7f1df'],
  [/milk|paal/, 'i-milk'],
  [/ghee|butter|neyyi|nei/, 'i-ghee'],
  [/oil/, 'i-oil'],
  [/water|stock|broth/, 'i-water'],
  [/salt|uppu|namak/, 'i-salt'],
  [/sugar|jaggery|gur|bellam|sakkarai/, 'i-powder|#ffffff'],
  [/flour|maida|atta|besan|rava|semolina|sooji/, 'i-flour'],
  [/lemon|lime|nimbu/, 'i-lemon'],
  [/mango/, 'i-mango'],
  [/carrot/, 'i-carrot'],
  [/peas|matar|batani/, 'i-pea'],
  [/cashew|kaju|almond|badam|peanut|groundnut|walnut|pistachio|nut/, 'i-nut'],
  [/coconut|kobbari|thengai|thenga/, 'i-coconut'],
  [/rose water|kewra/, 'i-rose'],
  [/baking soda|soda/, 'i-soda'],
  [/batter/, 'i-batter'],
  [/\bice\b/, 'i-ice'],
]
export function ingredientIcon(name) {
  const n = String(name || '').toLowerCase()
  for (const [re, spec] of RULES) if (re.test(n)) return spec
  return 'i-bowl' // honest fallback: "an ingredient in a bowl"
}

// ---------- the finished dish, assembled from the recipe itself
// A curry or rice cover is drawn from what is really in it: the gravy colour from the dish, the pieces from its main
// ingredient (by weight). Never a fixed picture that can be wrong (no paneer in a chicken curry, no chicken in veg
// biryani).
const MAINS = [ // [name, test on an ingredient or title]
  ['chicken', /chicken|murgh|kodi|kozhi/],
  ['mutton', /mutton|lamb|goat|gosht|keema|mamsam|beef|pork/],
  ['prawn', /prawn|shrimp|jhinga|royyalu|chemmeen|\beral\b/],
  ['fish', /fish|\bmeen\b|machli|\bchepa|salmon|\btuna\b|pomfret|surmai|\bbasa\b|\bsole\b/],
  ['egg', /\beggs?\b|anda|guddu|muttai/],
  ['paneer', /paneer|cottage cheese|tofu/],
  ['chana', /chickpea|chana|chole|kabuli|rajma|kidney bean|lobia|black-eyed/],
  ['potato', /potato|aloo|bangala/],
  ['veg', /peas|matar|carrot|beans|cauliflower|gobi|capsicum|bell pepper|mixed veg|vegetable|brinjal|eggplant|okra|bhindi|mushroom|corn/],
]
export function mainOf(r) {
  const title = `${r.title || ''}`.toLowerCase()
  for (const [m, re] of MAINS) if (re.test(title)) return m // the name says it: "Hara Chicken Curry"
  let best = null, bestG = 0
  for (const g of r.ingredients || []) {
    const n = String(g.name || '').toLowerCase()
    if (/powder|masala|stock|broth|sauce|paste/.test(n)) continue // chicken masala powder is not chicken
    const hit = MAINS.find(([, re]) => re.test(n))
    if (hit && (g.grams || 0) >= bestG) { best = hit[0]; bestG = g.grams || 0 }
  }
  return best || 'none'
}
export function gravyOf(r) {
  const t = `${r.title || ''} ${(r.tags || []).join(' ')}`.toLowerCase()
  if (/hara|green|palak|saag|spinach|methi|pudina|mint|coriander|cilantro|pesto/.test(t)) return 'green'
  if (/korma|kurma|white|shahi|malai|stew|moilee|molee|alfredo|cream/.test(t)) return 'white'
  if (/\bdal\b|daal|dhal|kadhi|sambar|lentil|yellow|turmeric/.test(t)) return 'yellow'
  return 'red'
}
const GRAVY = { red: ['#c9562a', '#e2874e'], green: ['#4f9a4c', '#7cc070'], white: ['#f3e6c8', '#fffaf0'], yellow: ['#e8b23c', '#f6d27a'] }

// pieces, drawn around (x, y) on a surface
const cube = (x, y, s = 13) => `<path d="M${x} ${y}l${s} -${s * .45}l${s} ${s * .45}l-${s} ${s * .45}Z" fill="#fffaf0"/><path d="M${x} ${y}v${s * .9}l${s} ${s * .45}v-${s * .9}M${x + s} ${y + s * .45}v${s * .9}l${s}-${s * .45}v-${s * .9}" fill="#f1e6cf"/>`
const PIECE = {
  chicken: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 16} ${y + 1}c0-9 10-13 19-9c5 2 7 6 6 9c-1 4-6 7-13 7c-7 0-12-2-12-7Z" fill="#e3a94a"/><path d="M${x + 8} ${y - 1}l9 -4" stroke-width="4.5"/><path d="M${x + 8} ${y - 1}l9 -4" stroke="#fffaf0" stroke-width="2"/><circle cx="${x + 18}" cy="${y - 6}" r="2.6" fill="#fffaf0" stroke-width="1.6"/><circle cx="${x + 19}" cy="${y - 2.5}" r="2.6" fill="#fffaf0" stroke-width="1.6"/></g>`,
  mutton: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 13} ${y - 2}c2-9 18-11 24-4c5 6 1 14-8 15c-9 1-18-2-16-11Z" fill="#6a3a22"/><path d="M${x + 6} ${y - 8}l7-5m-2-2a2.5 2.5 0 1 1 4 3" fill="#fffaf0" stroke-width="2"/></g>`,
  prawn: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 12} ${y - 4}c2-8 14-11 21-5c7 6 5 16-3 19c-4 1-7 0-8-2c5 0 9-3 8-8c-1-5-8-7-12-3c-2 2-4 1-6-1Z" fill="#fbe3d2"/><path d="M${x - 2} ${y - 9}l-1 5m7-3l-3 4m6 2l-5 1" fill="none" stroke-width="1.5"/></g>`,
  fish: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 15} ${y}c4-8 24-8 30 0c-6 8-26 8-30 0Z" fill="#f4efe6"/><path d="M${x - 4} ${y - 4}c2 3 2 6 0 8m7-8c2 3 2 6 0 8" fill="none" stroke-width="1.6"/></g>`,
  egg: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="15" ry="10" fill="#fffaf0"/><circle cx="${x}" cy="${y}" r="5.5" fill="#f2a523"/></g>`,
  paneer: (x, y) => cube(x - 13, y - 4),
  chana: (x, y) => [[0, 0], [9, 3], [-8, 4], [3, -6]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="5" fill="#e2b46a" stroke-width="1.8"/>`).join(''),
  potato: (x, y) => `<rect x="${x - 9}" y="${y - 7}" width="17" height="14" rx="3" fill="#f6d27a" transform="rotate(12 ${x} ${y})"/>`,
  veg: (x, y) => `<circle cx="${x - 7}" cy="${y}" r="4.5" fill="#6aa84f" stroke-width="1.8"/><rect x="${x}" y="${y - 6}" width="11" height="10" rx="2" fill="#ef8a2c" stroke-width="1.8"/><circle cx="${x + 4}" cy="${y + 8}" r="4" fill="#6aa84f" stroke-width="1.8"/>`,
  none: () => '',
}
const STEAM2 = '<g fill="none" stroke="var(--ink)" stroke-width="3.4" stroke-linecap="round" opacity=".38"><path d="M76 52C68 42 84 34 76 22"/><path d="M100 46C92 36 108 28 100 16"/><path d="M124 52C116 42 132 34 124 22"/></g>'
const garnish = (cx, cy, c = '#4fa04a') => `<g fill="${c}" stroke-width="2"><ellipse cx="${cx - 30}" cy="${cy + 2}" rx="6" ry="3" transform="rotate(-30 ${cx - 30} ${cy + 2})"/><ellipse cx="${cx + 34}" cy="${cy - 4}" rx="6" ry="3" transform="rotate(25 ${cx + 34} ${cy - 4})"/></g>`

function bowlCover(gravy, main) {
  const [g, hi] = GRAVY[gravy]
  const spots = [[72, 92, -20], [104, 88, 15], [128, 98, -8], [88, 104, 30]]
  const pieces = main === 'none' ? '' : spots.slice(0, main === 'chana' || main === 'veg' ? 3 : 4).map(([x, y, r]) => PIECE[main](x, y, r)).join('')
  return `<g ${S3}><path d="M14 92C14 148 52 176 100 176C148 176 186 148 186 92Z" fill="#efe6d6"/><path d="M18 114C42 138 158 138 182 114" fill="none" stroke="${g}" stroke-width="6"/><ellipse cx="100" cy="92" rx="86" ry="28" fill="#f7f1e4"/><ellipse cx="100" cy="94" rx="74" ry="21" fill="${g}"/><path d="M50 96C70 88 86 102 104 94C122 88 136 100 152 94" fill="none" stroke="${hi}" stroke-width="3.5"/>${pieces}${gravy === 'green' ? '<path d="M84 100c8-6 20-6 28 0" fill="none" stroke="#fffaf0" stroke-width="3"/>' : garnish(100, 96)}${STEAM2}</g>`
}
function riceCover(rice, main) {
  const fill = rice === 'yellow' ? '#f1c04a' : '#fbf6ea'
  const spots = [[78, 92, -18], [120, 96, 20], [100, 118, 5]]
  // on yellow rice golden chicken disappears: the browned drumstick drawing stands out there
  const piece = main === 'chicken' ? (x, y, r) => `<use href="#i-chicken" x="${x - 20}" y="${y - 20}" width="40" height="40" transform="rotate(${r} ${x} ${y})"/>` : PIECE[main]
  const pieces = main === 'none' ? '' : spots.map(([x, y, r]) => piece(x, y, r)).join('')
  const grains = [[70, 122, -25], [110, 116, 20], [138, 128, -15], [94, 136, 10], [60, 138, 30], [126, 140, -20], [84, 108, 15]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="2.8" transform="rotate(${r} ${x} ${y})" fill="#fffaf0" stroke-width="1.6"/>`).join('')
  return `<g ${S3}><ellipse cx="100" cy="150" rx="90" ry="26" fill="#fff"/><ellipse cx="100" cy="150" rx="72" ry="18" fill="#fbfaf8" stroke="#7d9bc4"/><path d="M34 146C38 100 68 68 100 64C132 68 162 100 166 146C140 164 60 164 34 146Z" fill="${fill}"/>${rice === 'yellow' ? '<g fill="none" stroke="#e78a2a" stroke-width="4"><path d="M54 134C62 112 80 96 98 90"/><path d="M122 152C132 136 144 124 156 120"/></g>' : ''}${grains}${pieces}<use href="#i-mint" x="92" y="54" width="26" height="26"/>${STEAM2}</g>`
}
function plateCover(main) {
  const spots = [[74, 136, -15], [104, 128, 20], [130, 140, -5], [92, 150, 35], [118, 154, 10]]
  return `<g ${S3}><ellipse cx="100" cy="146" rx="90" ry="26" fill="#fff"/><ellipse cx="100" cy="146" rx="72" ry="18" fill="#fbfaf8" stroke="#7d9bc4"/>${spots.map(([x, y, r]) => PIECE[main](x, y, r)).join('')}${garnish(100, 140)}<g transform="translate(0 48)">${STEAM2}</g></g>`
}
// a sandwich: two cut halves on a plate; the filling band coloured from what is really in it, a cheese line when there is cheese
const FILL = { green: '#4f9a4c', red: '#d9452b', yellow: '#f2c230', white: '#fbf3df', brown: '#8a5a3a' }
export function fillingOf(r) {
  const t = `${r.title || ''} ${(r.ingredients || []).map((g) => g.name).join(' ')}`.toLowerCase()
  const title = String(r.title || '').toLowerCase()
  const pick = (s) => /palak|spinach|mint|pudina|pesto|cucumber|green chutney|hara|coriander chutney|lettuce|avocado/.test(s) ? 'green'
    : /tomato|tikka|schezwan|szechuan|chilli|chili|ketchup|beetroot/.test(s) ? 'red'
    : /\bcorn\b|egg|aloo|potato|cheese/.test(s) ? 'yellow'
    : /chicken|paneer|mayo|tuna/.test(s) ? 'white'
    : /chocolate|nutella|peanut butter|keema|mutton/.test(s) ? 'brown' : null
  return { fill: pick(title) || pick(t) || 'green', cheese: /cheese|cheddar|mozzarella/.test(t) }
}
// one sandwich half seen from the front: the bread's top face, and the cut side below it showing the layers
function wedge(fill, cheese, tf = '') {
  const B = '#f2c230' // toasted bread
  const top = '<path d="M28 112L104 46L168 112Z" fill="' + B + '"/><path d="M44 106L104 56L152 106" fill="none" stroke-width="2" opacity=".55"/>'
  const slice1 = '<path d="M28 112H168V121H28Z" fill="' + B + '"/>'
  const filling = `<path d="M28 121C36 116 42 127 52 121C62 115 68 127 80 121C90 115 98 127 110 121C120 115 128 127 140 121C150 115 158 127 168 121V133H28Z" fill="${FILL[fill]}"/>`
  const dots = fill === 'green' || fill === 'yellow' ? [[48, 128], [74, 127], [102, 129], [130, 127], [154, 128]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${fill === 'green' ? B : '#fffaf0'}" stroke-width="1.4"/>`).join('') : ''
  const chz = cheese ? '<path d="M28 133H168V138H150L146 145L140 138H96L91 146L85 138H54L50 144L45 138H28Z" fill="#f6d27a"/>' : ''
  const slice2 = `<path d="M28 ${cheese ? 138 : 133}H168V148H28Z" fill="${B}"/>`
  return `<g${tf ? ` transform="${tf}"` : ''}>${top}${slice1}${filling}${dots}${chz}${slice2}</g>`
}
function sandwichCover(fill, cheese) {
  return `<g ${S3}><ellipse cx="100" cy="178" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="156" rx="92" ry="22" fill="#fff"/><ellipse cx="100" cy="156" rx="74" ry="15" fill="#fbfaf8" stroke="#7d9bc4"/>${wedge(fill, cheese, 'translate(46 -10) scale(.78)')}${wedge(fill, cheese, 'translate(-6 8)')}</g>`
}
/** The symbol markup for a cover id made by coverFor (c-bowl-<gravy>-<main> or c-rice-<colour>-<main>), or null. */
export function coverSymbol(id) {
  if (id.startsWith('c-sw-')) return sweetSymbol(id)
  const sw = /^c-sand-([a-z]+)-(cheese|plain)$/.exec(id)
  if (sw) return FILL[sw[1]] ? `<symbol id="${id}" viewBox="0 0 200 200">${sandwichCover(sw[1], sw[2] === 'cheese')}</symbol>` : null
  const m = /^c-(bowl|rice|plate)-([a-z]+)-([a-z]+)$/.exec(id)
  if (!m || !PIECE[m[3]]) return null
  const body = m[1] === 'bowl' ? (GRAVY[m[2]] ? bowlCover(m[2], m[3]) : null) : m[1] === 'rice' ? riceCover(m[2], m[3]) : plateCover(m[3])
  return body && `<symbol id="${id}" viewBox="0 0 200 200">${body}</symbol>`
}

/**
 * The picture from the reader's own description of the dish (recipe.picture: form, main, colour, cheese). This is
 * what decides it for every recipe read since 2026-12-01; older recipes fall back to the word rules below.
 */
const MAINS_OK = ['chicken', 'mutton', 'prawn', 'fish', 'egg', 'paneer', 'chana', 'potato', 'veg', 'none']
function fromPicture(p) {
  const main = MAINS_OK.includes(p.main) ? p.main : 'none'
  // the crayon print has no brown (dark brown prints as solid ink and hides the pieces): brown gravies use the red-brown one
  const colour = GRAVY[p.colour] ? p.colour : 'red'
  switch (p.form) {
    case 'curry_bowl': case 'soup_bowl': return `c-bowl-${colour}-${main}`
    case 'dal_bowl': return main === 'none' ? 'd-dal' : `c-bowl-yellow-${main}`
    case 'salad': return 'c-bowl-green-veg'
    case 'rice': return `c-rice-${['yellow', 'red', 'brown'].includes(colour) ? 'yellow' : 'white'}-${main}`
    case 'dry_plate': return main !== 'none' && main !== 'potato' ? `c-plate-dry-${main}` : 'd-plate'
    case 'sandwich': return `c-sand-${FILL[colour] ? colour : 'green'}-${p.cheese ? 'cheese' : 'plain'}`
    case 'burger': return 'd-burger'
    case 'pizza': return 'd-pizza'
    case 'wrap': return 'd-wrap'
    case 'flatbread': return 'd-roti'
    case 'pasta': return 'd-pasta'
    case 'noodles': return 'd-noodles'
    case 'skewers': return 'd-skewers'
    case 'tacos': return 'd-tacos'
    case 'idli': return 'd-idli'
    case 'dosa': return 'd-dosa'
    case 'fried_snack': return 'd-fritters'
    case 'samosa': return 'd-samosa'
    case 'drink': return 'd-lassi'
    case 'dessert_bowl': return 'd-dessert'
    case 'sweet_balls': return 'd-jamun'
    default: return null
  }
}

/** The finished dish for the recipe header and cards. */
export function coverFor(r) {
  const t = `${r.title || ''} ${(r.tags || []).join(' ')}`.toLowerCase()
  const title = String(r.title || '').toLowerCase()
  // a few shapes the dish's own name settles beyond doubt, whatever was guessed before these drawings existed
  if (/skewer|satay|shashlik|seekh|kebab on stick|on a stick|\bsticks?\b.*(tikka|kebab|paneer|chicken)/.test(title)) return 'd-skewers'
  if (/\btacos?\b/.test(title)) return 'd-tacos'
  // cakes, cookies, shakes, hot chocolate... by name, then by what the reader saw
  const sw = sweetKind(title) || FORM_KIND[r.picture?.form]
  if (sw) return sweetCover(sw, title, r.picture?.colour)
  if (r.picture?.form) { const id = fromPicture(r.picture); if (id) return id }
  // what the dish IS comes first (a "Palak Corn Cheese Sandwich" is a sandwich, not a palak curry): by its name
  if (/sandwich|toastie|panini|grilled cheese|\btoast\b|\bsub\b|club sandwich/.test(title)) { const f = fillingOf(r); return `c-sand-${f.fill}-${f.cheese ? 'cheese' : 'plain'}` }
  if (/burger|slider/.test(title)) return 'd-burger'
  if (/pizza/.test(title)) return 'd-pizza'
  if (/\bwraps?\b|\brolls?\b|frankie|kathi|shawarma|burrito|quesadilla/.test(title)) return 'd-wrap'
  if (/pasta|spaghetti|penne|macaroni|fusilli|lasagn|alfredo|arrabbiata/.test(title)) return 'd-pasta'
  if (/\bidl[iy]s?\b/.test(title)) return 'd-idli'
  if (/samosa|kachori/.test(title)) return 'd-samosa'
  if (/\bvadas?\b|vadai|pakod?r?as?\b|pakoda|bajji|bhaji|bonda|cutlet|tikki|fritter/.test(title)) return 'd-fritters'
  if (/\broti\b|chapat|paratha|parotta|naan|kulcha|phulka|\bpuri\b|poori|bhatura|thepla|flatbread/.test(title)) return 'd-roti'
  if (/dosa|uttapam|pesarattu/.test(t)) return 'd-dosa'
  if (/lassi|shake|smoothie|juice|milkshake|buttermilk|chaas|\bchai\b|\btea\b|coffee/.test(t) || r.category === 'Drinks') return 'd-lassi'
  if (/jamun|rasgulla|ladoo|laddu/.test(t)) return 'd-jamun'
  if (!SAVOURY_CAKE.test(t) && (/kheer|payasam|halwa|pudding|dessert|sweet|cake|cookie/.test(t) || r.category === 'Dessert')) return 'd-dessert'
  if (/ramen|noodle|chow mein|hakka|lo mein|pad thai/.test(t)) return 'd-noodles'
  const main = mainOf(r)
  if (/biryani|biriyani|pulao|pulav|fried rice|pilaf|tahari|tehri/.test(t) || r.category === 'Rice') return `c-rice-${/biryani|biriyani|tahari|tehri/.test(t) ? 'yellow' : 'white'}-${main}`
  if (/sambar|\bdal\b|daal|dhal|rasam|lentil|soup|bisi bele|khichdi/.test(t) && main === 'none') return 'd-dal'
  if (/curry|masala|korma|kurma|gravy|stew|saag|palak|kadhi|sambar|\bdal\b|daal|dhal|soup|kosha|kassa|chettinad|vindaloo|tikka|butter|makhani|kadai|karahi|do pyaza|rogan|salan|pulusu|kuzhambu|gassi|moilee|molee/.test(t) || ['Curry', 'Soup'].includes(r.category))
    return `c-bowl-${gravyOf(r)}-${main}`
  // dry dishes (fry, roast, paratha...): a plate, never a bowl of gravy; with its main ingredient when there is one
  return main !== 'none' && main !== 'potato' ? `c-plate-dry-${main}` : 'd-plate'
}

export const iu = (spec) => { const [id, c] = String(spec).split('|'); return `<use href="#${id}"${c ? ` style="--c:${c}"` : ''}/>` }
