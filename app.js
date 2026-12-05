// Configuration Supabase (même projet que wishlist-copaing)
var SUPABASE_URL = 'https://prkzmvxjgcmedfenicqk.supabase.co';
var SUPABASE_KEY = 'sb_publishable_Nngq_11QUQMSL3ksH9nOGA_0MAj8ubp';

// Éléments DOM
var gallery = null;
var loading = null;
var emptyState = null;
var errorState = null;
var modal = null;
var modalImage = null;
var modalInfo = null;
var retryBtn = null;
var closeBtn = null;
var prevBtn = null;
var nextBtn = null;

// Données
var allPhotos = [];
var currentPhotoIndex = 0;

// Fonction XHR pour communiquer avec Supabase (ES5 pur)
function supabaseRequest(table, action, data) {
    return new Promise(function(resolve, reject) {
        var xhr = new XMLHttpRequest();
        var url = SUPABASE_URL + '/rest/v1/' + table;

        // Construire l'URL complète avant d'ouvrir la connexion
        if (action === 'select') {
            url += '?select=*&order=created_at.desc';
        }

        xhr.open(action === 'select' ? 'GET' : 'POST', url, true);
        xhr.setRequestHeader('apikey', SUPABASE_KEY);
        xhr.setRequestHeader('Authorization', 'Bearer ' + SUPABASE_KEY);
        xhr.setRequestHeader('Content-Type', 'application/json');

        if (action === 'select') {
            xhr.setRequestHeader('Prefer', 'return=representation');
        }

        xhr.onload = function() {
            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    var response = JSON.parse(xhr.responseText);
                    resolve({ data: response, error: null });
                } catch (e) {
                    reject({ error: 'Erreur de parsing JSON' });
                }
            } else {
                try {
                    var errorResponse = JSON.parse(xhr.responseText);
                    reject({ error: errorResponse.message || 'Erreur HTTP ' + xhr.status });
                } catch (e) {
                    reject({ error: 'Erreur HTTP ' + xhr.status });
                }
            }
        };

        xhr.onerror = function() {
            reject({ error: 'Erreur de réseau' });
        };

        if (action === 'select') {
            xhr.send();
        } else if (action === 'insert') {
            xhr.send(JSON.stringify(data));
        }
    });
}

// Initialisation
function init() {
    gallery = document.getElementById('gallery');
    loading = document.getElementById('loading');
    emptyState = document.getElementById('empty-state');
    errorState = document.getElementById('error-state');
    modal = document.getElementById('modal');
    modalImage = document.getElementById('modal-image');
    modalInfo = document.getElementById('modal-info');
    retryBtn = document.getElementById('retry-btn');
    closeBtn = document.querySelector('.close');
    prevBtn = document.getElementById('prev-btn');
    nextBtn = document.getElementById('next-btn');

    // Charger les photos directement (pas de dépendance Supabase)
    loadPhotos();

    // Event listeners
    if (retryBtn) {
        retryBtn.addEventListener('click', loadPhotos);
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', showPrevPhoto);
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', showNextPhoto);
    }

    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeModal();
            }
        });
    }

    // Navigation au clavier
    document.addEventListener('keydown', function(e) {
        if (modal.classList.contains('hidden')) return;

        if (e.key === 'ArrowLeft') {
            showPrevPhoto();
        } else if (e.key === 'ArrowRight') {
            showNextPhoto();
        } else if (e.key === 'Escape') {
            closeModal();
        }
    });
}

// Charger les photos depuis Supabase
function loadPhotos() {
    showLoading();
    hideError();
    hideEmpty();

    console.log('Chargement des photos depuis Supabase...');
    console.log('SUPABASE_URL:', SUPABASE_URL);
    console.log('SUPABASE_KEY:', SUPABASE_KEY ? 'Définie' : 'NON DÉFINIE');

    // Utiliser XHR au lieu de la librairie Supabase
    supabaseRequest('photos', 'select')
        .then(function(response) {
            hideLoading();
            console.log('Réponse Supabase:', response);

            if (response.error) {
                console.error('Erreur Supabase:', response.error);
                showError('Erreur: ' + response.error);
            } else if (response.data && response.data.length > 0) {
                console.log('Photos chargées:', response.data.length);
                displayPhotos(response.data);
            } else {
                console.log('Aucune photo trouvée');
                showEmpty();
            }
        })
        .catch(function(error) {
            hideLoading();
            console.error('Erreur catch:', error);
            showError('Erreur de connexion: ' + (error.error || error.message));
        });
}

// Afficher les photos dans la galerie
function displayPhotos(photos) {
    gallery.innerHTML = '';

    // Stocker toutes les photos pour la navigation
    allPhotos = photos;

    var photoGrid = document.createElement('div');
    photoGrid.className = 'photo-grid';

    for (var i = 0; i < photos.length; i++) {
        var photo = photos[i];
        var photoItem = createPhotoItem(photo, i);
        photoGrid.appendChild(photoItem);
    }

    gallery.appendChild(photoGrid);
}

// Créer un élément photo
function createPhotoItem(photo, index) {
    var item = document.createElement('div');
    item.className = 'photo-item';

    var img = document.createElement('img');
    img.src = photo.image_data || photo.url;
    img.alt = photo.title || 'Photo';
    img.onerror = function() {
        this.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23666" x="50%25" y="50%25" text-anchor="middle"%3EImage%3C/text%3E%3C/svg%3E';
    };

    var info = document.createElement('div');
    info.className = 'photo-info';

    var title = document.createElement('div');
    title.className = 'photo-title';
    title.textContent = photo.title || 'Sans titre';

    var date = document.createElement('div');
    date.className = 'photo-date';
    if (photo.created_at) {
        date.textContent = formatDate(photo.created_at);
    }

    info.appendChild(title);
    info.appendChild(date);
    item.appendChild(img);
    item.appendChild(info);

    item.addEventListener('click', function() {
        openModal(index);
    });

    return item;
}

// Ouvrir le modal avec la photo
function openModal(index) {
    currentPhotoIndex = index;
    updateModalContent();
    modal.classList.remove('hidden');
}

// Mettre à jour le contenu du modal
function updateModalContent() {
    var photo = allPhotos[currentPhotoIndex];
    if (!photo) return;

    modalImage.src = photo.image_data || photo.url;
    modalInfo.innerHTML = '';

    if (photo.title) {
        var title = document.createElement('h2');
        title.textContent = photo.title;
        modalInfo.appendChild(title);
    }

    if (photo.description) {
        var desc = document.createElement('p');
        desc.textContent = photo.description;
        modalInfo.appendChild(desc);
    }

    if (photo.created_at) {
        var date = document.createElement('p');
        date.className = 'photo-date';
        date.textContent = 'Créé le: ' + formatDate(photo.created_at);
        modalInfo.appendChild(date);
    }

    // Cacher/montrer les boutons de navigation
    if (prevBtn) {
        prevBtn.style.display = currentPhotoIndex > 0 ? 'block' : 'none';
    }
    if (nextBtn) {
        nextBtn.style.display = currentPhotoIndex < allPhotos.length - 1 ? 'block' : 'none';
    }
}

// Photo précédente
function showPrevPhoto() {
    if (currentPhotoIndex > 0) {
        currentPhotoIndex--;
        updateModalContent();
    }
}

// Photo suivante
function showNextPhoto() {
    if (currentPhotoIndex < allPhotos.length - 1) {
        currentPhotoIndex++;
        updateModalContent();
    }
}

// Fermer le modal
function closeModal() {
    modal.classList.add('hidden');
    modalImage.src = '';
}

// Formater la date
function formatDate(dateString) {
    var date = new Date(dateString);
    var options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('fr-FR', options);
}

// Fonctions utilitaires pour l'affichage
function showLoading() {
    loading.classList.remove('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

function showEmpty() {
    emptyState.classList.remove('hidden');
}

function hideEmpty() {
    emptyState.classList.add('hidden');
}

function showError(message) {
    errorState.querySelector('p').textContent = message || 'Erreur';
    errorState.classList.remove('hidden');
}

function hideError() {
    errorState.classList.add('hidden');
}

// Démarrer l'application quand le DOM est chargé
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
