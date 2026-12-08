import '../../design-system/typography/fonts.css';
import '../../design-system/typography/type.css';
import '../../design-system/materials/materials.css';
import '../../engine/src/styles/base.css';
import '../../design-system/colors/themes.css';
import '../../design-system/grids/grid.css';
import '../../design-system/spacing/utilities.css';
import '../../layouts/layouts.css';
import '../../components/styles/components.css';
import './deck.css';
import '../../engine/src/styles/motion.css';
import './motion.css';
import { mountDeck } from '../../engine/src';
import { roboticsDeck } from './deck';

mountDeck(roboticsDeck);
