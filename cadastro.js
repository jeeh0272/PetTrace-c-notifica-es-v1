import { supabase } from './supabase-config.js';

let latitudeSelecionada = null;
let longitudeSelecionada = null;

// Fotos padrão fofas caso o usuário não envie uma foto
const FOTOS_PADRAO = {
    cao: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=600',
    gato: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600',
    ave: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=600',
    outros: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?w=600'
};

// Muda o texto do botão de foto ao escolher um arquivo
document.getElementById('fotoFile')?.addEventListener('change', function(e) {
    const labelText = document.getElementById('fotoLabelText');
    if (e.target.files && e.target.files[0]) {
        labelText.innerText = "Foto Selecionada! 📸";
    } else {
        labelText.innerText = "Escolher da Galeria";
    }
});

function capturarLocalizacaoGPS() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                latitudeSelecionada = position.coords.latitude;
                longitudeSelecionada = position.coords.longitude;
                
                const inputLocal = document.getElementById('petLocalizacao');
                if (inputLocal) {
                    inputLocal.placeholder = "📍 GPS ativo! Ou digite outro endereço...";
                }
            },
            () => console.log("GPS recusado.")
        );
    }
}

async function buscarCoordenadasPorTexto(endereco) {
    try {
        const buscaTermo = `${endereco}, Brasil`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(buscaTermo)}&limit=1`;
        
        const response = await fetch(url, { headers: { 'User-Agent': 'PetTraceApp/1.0' } });
        const dados = await response.json();

        if (dados && dados.length > 0) {
            latitudeSelecionada = parseFloat(dados[0].lat);
            longitudeSelecionada = parseFloat(dados[0].lon);
            return true;
        }
        return false;
    } catch (error) {
        return false;
    }
}

document.getElementById('petForm').addEventListener('submit', async function(event) {
    event.preventDefault();

    const btnSubmit = event.target.querySelector('.btn-submit');
    if (btnSubmit) {
        btnSubmit.innerText = "PUBLICANDO...";
        btnSubmit.disabled = true;
    }

    try {
        const especieSelecionada = document.getElementById('petEspecie').value;
        const fotoInput = document.getElementById('fotoFile');
        const fotoFile = fotoInput && fotoInput.files ? fotoInput.files[0] : null;

        // Se NÃO escolheu foto, pega a foto padrão da espécie selecionada
        let fotoUrl = FOTOS_PADRAO[especieSelecionada] || FOTOS_PADRAO.outros;

        const converterParaBase64 = (file) => {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => resolve(reader.result);
                reader.onerror = (error) => reject(error);
            });
        };

        if (fotoFile) {
            try {
                fotoUrl = await converterParaBase64(fotoFile);
            } catch (error) {
                console.error("Erro ao converter foto:", error);
            }
        }

        const localizacaoTexto = document.getElementById('petLocalizacao').value;
        if (localizacaoTexto.trim() !== "") {
            await buscarCoordenadasPorTexto(localizacaoTexto);
        }

        const descricaoTexto = document.getElementById('petDescricao').value.trim();

        const petData = {
            nome: document.getElementById('petNome').value,
            especie: especieSelecionada,
            situacao: document.getElementById('petSituacao').value,
            idade: document.getElementById('petIdade').value,
            localizacao: localizacaoTexto,
            sexo: document.getElementById('petSexo')?.value || null,
            porte: document.getElementById('petPorte')?.value || null,
            castrado: document.getElementById('petCastrado')?.value || null,
            descricao: descricaoTexto !== "" ? descricaoTexto : "Pet cadastrado para adoção/busca no PetTrace.",
            foto: fotoUrl,
            latitude: latitudeSelecionada,
            longitude: longitudeSelecionada
        };

        const { error } = await supabase.from('pets').insert([petData]);

        if (error) throw error;

        alert("Sucesso! Pet publicado no PetTrace.");
        document.getElementById('petForm').reset();
        window.location.href = "adocao.html";
        
    } catch (e) {
        console.error("Erro ao salvar no Supabase:", e);
        alert("Ops, algo deu errado: " + (e.message || "Erro desconhecido"));
    } finally {
        if (btnSubmit) {
            btnSubmit.innerText = "PUBLICAR PET";
            btnSubmit.disabled = false;
        }
    }
});

capturarLocalizacaoGPS();