import { useEffect, useState } from 'react';
import {
	View,
	TouchableOpacity,
	Animated,
	ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Texto from '../../template/Texto';
import { ScaleButton } from '../../template/AnimatedElements';
import { Add, Clock, Cup } from 'iconsax-react-nativejs';
import {
	guardarPartidaRapida,
	PartidaRapidaRegistro,
} from '../../lib/rankingRapida';

function formatTime(seg: number) {
	const m = Math.floor(seg / 60)
		.toString()
		.padStart(2, '0');
	const s = (seg % 60).toString().padStart(2, '0');
	return `${m}:${s}`;
}

export default function RapidaResultadoPage() {
	const params = useLocalSearchParams<{
		correctas: string;
		tiempo: string;
		partidaId?: string;
	}>();

	const correctas = parseInt(params.correctas ?? '0', 10);
	const tiempo = parseInt(params.tiempo ?? '0', 10);

	// Identificador único de la partida actual
	const [partidaId] = useState(
		() => params.partidaId ?? Date.now().toString()
	);

	// Estado del ranking
	const [ranking, setRanking] = useState<PartidaRapidaRegistro[]>([]);
	const [cargandoRanking, setCargandoRanking] = useState(true);

	const [fadeAnim] = useState(() => new Animated.Value(0));
	const scoreScale = useState(() => new Animated.Value(0.5))[0];

	useEffect(() => {
		Animated.parallel([
			Animated.timing(fadeAnim, {
				toValue: 1,
				duration: 400,
				useNativeDriver: true,
			}),
			Animated.spring(scoreScale, {
				toValue: 1,
				friction: 5,
				tension: 80,
				useNativeDriver: true,
			}),
		]).start();

		// Guarda la partida y obtiene el ranking actualizado (Top 4)
		guardarPartidaRapida({
			id: partidaId,
			correctas,
			tiempo,
		})
			.then(rankingOrdenado => {
				setRanking(rankingOrdenado.slice(0, 4));
				setCargandoRanking(false);
			})
			.catch(() => {
				setCargandoRanking(false);
			});
	}, [fadeAnim, scoreScale, partidaId, correctas, tiempo]);

	const esPrimerPuesto = ranking.length > 0 && ranking[0].id === partidaId;
	const estaEnTop4 = ranking.some(item => item.id === partidaId);

	return (
		<Animated.View style={{ flex: 1, opacity: fadeAnim }}>
			{/* Header */}
			<View className="flex-row justify-between items-center p-5">
				<TouchableOpacity
					className="w-ancho h-alto justify-center items-center card"
					onPress={() => router.replace('/')}
				>
					<Add
						color="white"
						size={28}
						style={{ transform: [{ rotate: '45deg' }] }}
					/>
				</TouchableOpacity>
				<Texto className="text-primario text-h2 font-pixel">
					RESULTADOS
				</Texto>
				<View className="w-ancho" />
			</View>

			
				{/* Score principal */}
				<Animated.View
					style={{ transform: [{ scale: scoreScale }] }}
					className="items-center justify-center gap-3 my-6"
				>
					<Texto
						className="text-color font-pixel"
						style={{ fontSize: 96, lineHeight: 90 }}
					>
						{correctas}
					</Texto>
					<Texto className="text-segundario text-h4 font-pixel uppercase">
						{correctas === 1
							? 'bandera acertada'
							: 'banderas acertadas'}
					</Texto>

					{esPrimerPuesto && (
						<View className="bg-color/20 border border-color px-4 py-1.5 rounded-full mt-2">
							<Texto className="text-color font-pixel text-sm">
								¡NUEVO RECORD! 🏆
							</Texto>
						</View>
					)}
				</Animated.View>

				{/* Sección de Ranking de Partidas */}
				<View className="bg-card border border-border rounded-rounded2 p-5 mx-5">
					<View className="flex-row items-center justify-between mb-4">
						<View className="flex-row items-center gap-2.5">
							<Cup size={24} color="#a1ec3c" variant="Bold" />
							<Texto className="text-primario text-h3 font-pixel">
								RANKING
							</Texto>
						</View>
						<Texto className="text-segundario text-xs font-pixel">
							TOP 4 MEJORES
						</Texto>
					</View>

					{cargandoRanking ? (
						<View className="py-6 items-center justify-center">
							<ActivityIndicator size="small" color="#a1ec3c" />
						</View>
					) : ranking.length === 0 ? (
						<View className="py-4 items-center">
							<Texto className="text-segundario text-sm">
								No hay partidas registradas todavía.
							</Texto>
						</View>
					) : (
						<View>
							{ranking.map((item, index) => {
								const esActual = item.id === partidaId;
								return (
									<View
										key={item.id}
										className={`p-3.5 rounded-rounded border mb-2.5 ${
											esActual
												? 'bg-color/10 border-color'
												: 'bg-fondo/70 border-border'
										}`}
									>
										<View className="flex-row justify-between items-center">
											<View className="flex-row items-center gap-2.5 flex-1 pr-2">
												{/* Badge número de posición */}
												<View
													className={`w-7 h-7 rounded-full items-center justify-center ${
														index === 0
															? 'bg-color'
															: index === 1
																? 'bg-slate-300'
																: index === 2
																	? 'bg-amber-600'
																	: 'bg-border/60'
													}`}
												>
													<Texto
														className={`font-pixel text-xs ${
															index === 0
																? 'text-fondo font-bold'
																: index === 1
																	? 'text-slate-900 font-bold'
																	: index === 2
																		? 'text-white font-bold'
																		: 'text-segundario'
														}`}
													>
														{index + 1}°
													</Texto>
												</View>

												{/* Formato: "1- puesto: 22 banderas acertadas en 22 sec -15/11" */}
												<View className="flex-1">
													<Texto className="font-pixel text-base text-primario">
														
														{item.correctas}{' '}
														{item.correctas === 1
															? 'bandera acertada'
															: 'banderas acertadas'}
													</Texto>
													<Texto className="text-segundario text-sm font-sans mt-0.5">
														en {item.tiempo} sec -{' '}
														{item.fecha}
													</Texto>
												</View>
											</View>

											{esActual && (
												<View className="bg-color px-2.5 py-1 rounded-full">
													<Texto className="text-fondo font-pixel text-[10px]">
														ACTUAL
													</Texto>
												</View>
											)}
										</View>
									</View>
								);
							})}

							{!estaEnTop4 && (
								<View className="mt-1 pt-3 border-t border-border">
									<Texto className="text-segundario text-xs font-pixel mb-1">
										TU PARTIDA ACTUAL:
									</Texto>
									<Texto className="text-primario text-sm font-sans">
										{correctas}{' '}
										{correctas === 1
											? 'bandera acertada'
											: 'banderas acertadas'}{' '}
										en {tiempo} sec - (fuera del top 4)
									</Texto>
								</View>
							)}
						</View>
					)}
				</View>

				{/* Motivo de fin y Tiempo */}
				

				{/* Botones de acción */}
				<View className="gap-4 mt-auto mx-5 mb-5">

					<View className="rounded-rounded2 p-screen flex-row items-center gap-4 bg-card border border-border">
						<Clock size={26} color="#a1ec3c" variant="Bold" />
						<View>
							<Texto className="text-h3 font-pixel text-primario">
								TIEMPO TRANSCURRIDO
							</Texto>
							<Texto className="text-segundario text-h4 font-pixel">
								{formatTime(tiempo)}
							</Texto>
						</View>
					</View>
					<ScaleButton
						className="bg-color rounded-rounded2 py-5 items-center justify-center"
						onPress={() => router.replace('/rapida/1')}
					>
						<Texto className="text-fondo text-h2 font-pixel">
							JUGAR DE NUEVO
						</Texto>
					</ScaleButton>

					<ScaleButton
						className="bg-card border border-border rounded-rounded2 py-5 items-center justify-center"
						onPress={() => router.replace('/')}
					>
						<Texto className="text-primario text-h2 font-pixel">
							VOLVER AL INICIO
						</Texto>
					</ScaleButton>
				</View>
			
		</Animated.View>
	);
}
