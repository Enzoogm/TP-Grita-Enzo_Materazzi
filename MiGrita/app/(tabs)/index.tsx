import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Audio } from 'expo-av';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  interpolate,
  Extrapolation
} from 'react-native-reanimated';

export default function App() {
  const [grabadora, setGrabadora] = useState(null);
  const nivelDeEnergia = useSharedValue(0);
  const temporizadorResiduo = useRef(null);

  useEffect(() => {
    iniciarCapturaDeAudio();
    return () => detenerCapturaDeAudio();
  }, []);

  async function solicitarPermisosDeMicrofono() {
    const respuesta = await Audio.requestPermissionsAsync();
    return respuesta.status === 'granted';
  }

  async function configurarModoDeAudio() {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });
  }

  function actualizarVolumenEnTiempoReal(estadoDeGrabacion) {
    if (estadoDeGrabacion.metering !== undefined) {
      const volumenFisico = estadoDeGrabacion.metering;

      // 🔥 RANGO MÁS AMPLIO (más difícil)
      const energiaBase = interpolate(
        volumenFisico, 
        [-60, -5],   // antes: [-20, -2]
        [0, 100], 
        Extrapolation.CLAMP
      );

      // ⚡ CURVA NO LINEAL (más difícil al final)
      const energiaFinal = Math.pow(energiaBase / 100, 2) * 100;

      if (energiaFinal > nivelDeEnergia.value) {
        if (temporizadorResiduo.current) {
          clearTimeout(temporizadorResiduo.current);
        }
        
        nivelDeEnergia.value = withTiming(energiaFinal, { duration: 400 });
        
        temporizadorResiduo.current = setTimeout(() => {
          nivelDeEnergia.value = withTiming(0, { duration: 4000 });
        }, 2000);
      }
    }
  }

  async function iniciarCapturaDeAudio() {
    const tienePermisos = await solicitarPermisosDeMicrofono();
    if (!tienePermisos) return;

    await configurarModoDeAudio();

    const nuevaGrabadora = new Audio.Recording();
    
    try {
      await nuevaGrabadora.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      nuevaGrabadora.setProgressUpdateInterval(50);
      nuevaGrabadora.setOnRecordingStatusUpdate(actualizarVolumenEnTiempoReal);
      await nuevaGrabadora.startAsync();
      setGrabadora(nuevaGrabadora);
    } catch (error) {
      console.error(error);
    }
  }

  async function detenerCapturaDeAudio() {
    if (grabadora) {
      await grabadora.stopAndUnloadAsync();
    }
    if (temporizadorResiduo.current) {
      clearTimeout(temporizadorResiduo.current);
    }
  }

  const estiloInstruccion = useAnimatedStyle(() => {
    const opacidad = interpolate(nivelDeEnergia.value, [0, 5], [1, 0], Extrapolation.CLAMP);
    return { opacity: opacidad };
  });

  const estiloLineaUno = useAnimatedStyle(() => {
    const opacidad = interpolate(nivelDeEnergia.value, [10, 30], [0, 1], Extrapolation.CLAMP);
    return { opacity: opacidad };
  });

  const estiloLineaDos = useAnimatedStyle(() => {
    const opacidad = interpolate(nivelDeEnergia.value, [35, 55], [0, 1], Extrapolation.CLAMP);
    return { opacity: opacidad };
  });

  const estiloLineaTres = useAnimatedStyle(() => {
    const opacidad = interpolate(nivelDeEnergia.value, [60, 80], [0, 1], Extrapolation.CLAMP);
    return { opacity: opacidad };
  });

  const estiloLineaCuatro = useAnimatedStyle(() => {
    const opacidad = interpolate(nivelDeEnergia.value, [85, 100], [0, 1], Extrapolation.CLAMP);
    const escala = interpolate(nivelDeEnergia.value, [85, 100], [0.9, 1.1], Extrapolation.CLAMP);
    return { opacity: opacidad, transform: [{ scale: escala }] };
  });

  return (
    <View style={estilos.contenedorPrincipal}>
      
      <Animated.View style={[estilos.contenedorAbsoluto, estiloInstruccion]}>
        <Text style={estilos.textoInstruccion}>Habla o grita</Text>
      </Animated.View>

      <View style={estilos.contenedorPoema}>
        
        <Animated.Text style={[estilos.textoBase, estilos.textoPaz, estiloLineaUno]}>
          Primero, la paz.
        </Animated.Text>
        
        <Animated.Text style={[estilos.textoBase, estilos.textoRuido, estiloLineaDos]}>
          Un ruido la quiebra.
        </Animated.Text>
        
        <Animated.Text style={[estilos.textoBase, estilos.textoGrito, estiloLineaTres]}>
          Nace un grito.
        </Animated.Text>
        
        <Animated.Text style={[estilos.textoBase, estilos.textoCaos, estiloLineaCuatro]}>
          y estalla el caos
        </Animated.Text>

      </View>

    </View>
  );
}

const estilos = StyleSheet.create({
  contenedorPrincipal: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  contenedorAbsoluto: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoInstruccion: {
    color: '#222',
    fontSize: 18,
    fontWeight: 'normal',
    textTransform: 'uppercase',
    letterSpacing: 4,
  },
  contenedorPoema: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
  },
  textoBase: {
    textAlign: 'center',
    letterSpacing: 1,
  },
  textoPaz: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '300',
  },
  textoRuido: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '300',
  },
  textoGrito: {
    color: '#ff5555',
    fontSize: 28,
    fontWeight: 'bold',
  },
  textoCaos: {
    color: '#ff0000',
    fontSize: 42,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginTop: 10,
    textShadowColor: 'rgba(255, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
});