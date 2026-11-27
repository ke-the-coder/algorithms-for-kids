import '@shared/styles.css';
import './styles.css';
import { classicLevel } from './logic/levels';
import { Game } from './ui/game';
import { classicSkin } from './ui/skin';

const host = document.getElementById('app');
if (host) new Game(host, classicLevel, classicSkin);
