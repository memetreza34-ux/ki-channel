import type {Project} from './types';
import {projekt as kitKatalog} from './kit-katalog/Video';
import {projekt as designKatalog} from './kit-katalog/DesignKatalog';
import {projekt as kitKatalogErklaeren} from './kit-katalog/ErklaerKatalog';
import {emojiKatalog, uiKatalog} from './kit-katalog/LottieKatalog';
import {effekte2Hell, effekte2Pop, effekteDunkel, effekteHell} from './kit-katalog/EffekteKatalog';
import {medienHell, medienNacht} from './kit-katalog/MedienKatalog';
import {projekt as soundKatalog} from './kit-katalog/SoundKatalog';
import {projekt as werbungDemo} from './werbung-demo/Video';
import {daten} from './wissen/Daten';
import {szenen} from './wissen/Szenen';
import {faecher} from './wissen/Faecher';
import {werkzeuge} from './wissen/WerkzeugBeispiele';
import {stilKatalog} from './wissen/StilKatalog';
import {mittelStilbilder} from './wissen/MittelStilbilder';
import {gpsMittel} from './wissen/GpsMittel';
import {bundestag} from './wissen/Bundestag';
import {eiffelturmTest} from './wissen/EiffelturmTest';
import {kaffeeBon} from './wissen/KaffeeBon';
import {flugrouteMix} from './wissen/FlugrouteMix';
import {blindflugNacht} from './wissen/BlindflugNacht';
import {phantomstau} from './wissen/Phantomstau';
import {phantomstauWelt} from './wissen/PhantomstauWelt';
import {kontaktlos} from './wissen/Kontaktlos';
import {glasMenschTest} from './wissen/GlasMenschTest';
import {waldkreis} from './wissen/Waldkreis';
import {steuerjahr} from './wissen/Steuerjahr';
import {ampelSensor} from './wissen/AmpelSensor';
import {cover} from './wissen/Cover';
import {dokuDemo} from './wissen/DokuDemo';
import {vorbildBausteine} from './wissen/VorbildBausteine';
// neu:import

export const PROJEKTE: Project[] = [
  kitKatalog,
  designKatalog,
  kitKatalogErklaeren,
  emojiKatalog,
  uiKatalog,
  effekteHell,
  effekteDunkel,
  effekte2Hell,
  effekte2Pop,
  medienHell,
  medienNacht,
  soundKatalog,
  werbungDemo,
  ...daten,
  ...szenen,
  ...faecher,
  ...werkzeuge,
  ...vorbildBausteine,
  ...stilKatalog,
  ...mittelStilbilder,
  ...gpsMittel,
  ...bundestag,
  ...eiffelturmTest,
  ...kaffeeBon,
  ...flugrouteMix,
  ...blindflugNacht,
  ...phantomstau,
  ...phantomstauWelt,
  ...kontaktlos,
  ...glasMenschTest,
  ...waldkreis,
  ...steuerjahr,
  ...ampelSensor,
  ...cover,
  ...dokuDemo,
  // neu:eintrag
];
