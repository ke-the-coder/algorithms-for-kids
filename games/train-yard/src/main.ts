import '@shared/styles.css';
import './styles.css';
import { Game } from './ui/game';

const host = document.getElementById('app');
if (host) new Game(host);
