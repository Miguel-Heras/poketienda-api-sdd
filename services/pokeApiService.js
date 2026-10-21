const axios = require('axios');

async function consultarEspeciePokemon(nombreEspecie) {
  const url = `${process.env.POKEAPI_BASE_URL}/${nombreEspecie.toLowerCase().trim()}`;

  try {
    const response = await axios.get(url);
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
    throw error;
  }
}

module.exports = {
  consultarEspeciePokemon
};