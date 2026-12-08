import '../../design-system/typography/fonts.css';
import '../../design-system/typography/type.css';
import '../../design-system/materials/materials.css';
import '../../engine/src/styles/base.css';
import '../../design-system/colors/themes.css';
import '../../design-system/grids/grid.css';
import '../../design-system/spacing/utilities.css';
import '../../layouts/layouts.css';
import '../../components/styles/components.css';
import '../../references/style-atlas/style-atlas.css';
import './sx.css';
import { mountDeck } from '../../engine/src';
import { signalsDeck } from './deck';

mountDeck(signalsDeck);
