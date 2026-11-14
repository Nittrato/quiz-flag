export interface PartidaRapidaRegistro {
	id: string;
	correctas: number;
	tiempo: number; // en segundos
	fecha: string; // formato "DD/MM", ej. "15/11"
	timestamp: number;
}

const STORAGE_KEY = '@quiz_flag_ranking_rapida';

// Registro de partidas en memoria para la sesión activa (100% seguro sin errores nativos)
let rankingEnMemoria: PartidaRapidaRegistro[] = [];

/**
 * Formatea una fecha a formato DD/MM (ej: "15/11")
 */
export function formatearFecha(date: Date = new Date()): string {
	const dia = date.getDate().toString().padStart(2, '0');
	const mes = (date.getMonth() + 1).toString().padStart(2, '0');
	return `${dia}/${mes}`;
}

/**
 * Ordena las partidas según las reglas especificadas:
 * 1. Arriba de todo va el que más banderas acierta (descendente)
 * 2. En caso de empate, menor tiempo primero (ascendente)
 * 3. En caso de empate en banderas y tiempo, la más reciente primero
 */
export function ordenarRanking(
	partidas: PartidaRapidaRegistro[]
): PartidaRapidaRegistro[] {
	return [...partidas].sort((a, b) => {
		// 1. Más banderas acertadas primero
		if (b.correctas !== a.correctas) {
			return b.correctas - a.correctas;
		}
		// 2. Desempate: Menor tiempo primero
		if (a.tiempo !== b.tiempo) {
			return a.tiempo - b.tiempo;
		}
		// 3. Más reciente primero
		return b.timestamp - a.timestamp;
	});
}

/**
 * Obtiene todas las partidas guardadas, ordenadas por ranking.
 * Utiliza memoria de sesión y localStorage (en web) de forma segura.
 */
export async function getRankingRapida(): Promise<PartidaRapidaRegistro[]> {
	try {
		if (typeof window !== 'undefined' && window.localStorage) {
			const raw = window.localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed: PartidaRapidaRegistro[] = JSON.parse(raw);
				rankingEnMemoria = ordenarRanking(parsed);
				return rankingEnMemoria;
			}
		}
	} catch {
		// Si localStorage no está disponible o falla, continúa con memoria
	}

	return ordenarRanking(rankingEnMemoria);
}

/**
 * Obtiene únicamente los 4 mejores registros del ranking
 */
export async function getTop4Rapida(): Promise<PartidaRapidaRegistro[]> {
	const ranking = await getRankingRapida();
	return ranking.slice(0, 4);
}

// Alias para compatibilidad
export const getTop5Rapida = getTop4Rapida;

/**
 * Guarda una nueva partida en el ranking evitando duplicados por `id`.
 * Retorna la lista completa ordenada.
 */
export async function guardarPartidaRapida(partida: {
	id?: string;
	correctas: number;
	tiempo: number;
}): Promise<PartidaRapidaRegistro[]> {
	const id =
		partida.id ??
		`${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

	// Si ya existe la partida por id (ej: re-renders en React), solo devolvemos el ranking ordenado
	if (rankingEnMemoria.some(p => p.id === id)) {
		return ordenarRanking(rankingEnMemoria);
	}

	const nueva: PartidaRapidaRegistro = {
		id,
		correctas: partida.correctas,
		tiempo: partida.tiempo,
		fecha: formatearFecha(),
		timestamp: Date.now(),
	};

	rankingEnMemoria = ordenarRanking([...rankingEnMemoria, nueva]);

	try {
		if (typeof window !== 'undefined' && window.localStorage) {
			window.localStorage.setItem(
				STORAGE_KEY,
				JSON.stringify(rankingEnMemoria.slice(0, 50))
			);
		}
	} catch {
		// Fallback silencioso sin dependencias nativas
	}

	return rankingEnMemoria;
}

/**
 * Función auxiliar para limpiar el ranking si se necesita
 */
export async function limpiarRankingRapida(): Promise<void> {
	rankingEnMemoria = [];
	try {
		if (typeof window !== 'undefined' && window.localStorage) {
			window.localStorage.removeItem(STORAGE_KEY);
		}
	} catch {
		// Ignorar
	}
}
