const axios = require('axios');

const TIEMPO_MAXIMO_MS = 5000;

async function consultarEspeciePokemon(nombreEspecie) {
  if (typeof nombreEspecie !== 'string' || !nombreEspecie.trim()) {
    const error = new Error('El campo pokemonEspecie es requerido y debe ser texto');
    error.statusCode = 400;
    throw error;
  }

  const especie = nombreEspecie.toLowerCase().trim();
  if (!/^[a-z0-9-]+$/.test(especie)) {
    const error = new Error('El campo pokemonEspecie solo puede contener letras sin acento, números y guiones (ejemplo: mr-mime)');
    error.statusCode = 400;
    throw error;
  }

  const url = `${process.env.POKEAPI_BASE_URL}/${especie}`;

  try {
    const response = await axios.get(url, { timeout: TIEMPO_MAXIMO_MS });
    const data = response.data;

    return {
      pokedexId: data.id,
      tipoPrincipal: data.types[0].type.name,
      spriteOficial: data.sprites.other['official-artwork'].front_default || data.sprites.front_default
    };
  } catch (error) {
    if (error.response && error.response.status === 404) {
      const err = new Error('El Pokémon especificado no existe en la PokéAPI oficial');
      err.statusCode = 400;
      throw err;
    }

    const err = new Error('PokéAPI no está disponible en este momento. Intenta de nuevo más tarde', { cause: error });
    err.statusCode = 503;
    err.expose = true;
    throw err;
  }
}

module.exports = {
  consultarEspeciePokemon
};