/**
 * Ponte entre a cena 3D e a seção "O Conselho". A cena desenha os membros girando em volta do
 * olho e publica aqui onde cada um aparece na tela; a seção põe um botão (com o nome) em cima
 * de cada um e avisa qual foi escolhido.
 */
export type Spot = { x: number; y: number; size: number; front: boolean };

export const COUNCIL_SIZE = 6;

let live = $state(false);
let selected = $state(-1);
let hold = $state(false);

export const councilStage = {
	/** a cena 3D está desenhando os membros (falso sem WebGL ou com as animações pausadas) */
	get live() {
		return live;
	},
	set live(value: boolean) {
		live = value;
	},
	/** índice do membro escolhido, ou -1 */
	get selected() {
		return selected;
	},
	set selected(value: number) {
		selected = value;
	},
	/** segura o giro enquanto o ponteiro está em cima de um membro, para dar tempo de clicar */
	get hold() {
		return hold;
	},
	set hold(value: boolean) {
		hold = value;
	},
	/** Fora da reatividade (mudam todo quadro): posição de cada membro na tela, em pixels. */
	spots: Array.from({ length: COUNCIL_SIZE }, (): Spot => ({ x: 0, y: 0, size: 0, front: true })),
	/** 0..1: quanto a estação do conselho está em cena */
	presence: 0
};
