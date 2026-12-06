// Configuration Supabase (même projet que wishlist-copaing)
var SUPABASE_URL = 'https://prkzmvxjgcmedfenicqk.supabase.co';
var SUPABASE_KEY = 'sb_publishable_Nngq_11QUQMSL3ksH9nOGA_0MAj8ubp';

// Configuration slideshow
var SLIDESHOW_INTERVAL = 30000; // 30 secondes en millisecondes
var FADE_DURATION = 1500; // doit correspondre à la transition CSS de .slideshow-image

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
var slideshow = null;
var slideshowImg1 = null;
var slideshowImg2 = null;
var slideshowTitle = null;
var slideshowDescription = null;
var slideshowStop = null;
var header = null;
var slideshowClock = null;

// Données
var allPhotos = [];
var currentPhotoIndex = 0;

// Variables slideshow
var slideshowInterval = null;
var slideshowIndex = 0;
var isSlideshowActive = false;
var currentSlideshowImg = 1;
var fadeEndTimer = null;
var hasAutoStartedSlideshow = false;

// Fonction XHR pour communiquer avec Supabase (ES5 pur)
function supabaseRequest(table, action, data) {
    return new Promise(function(resolve, reject) {
        var xhr = new XMLHttpRequest();
        var url = SUPABASE_URL + '/rest/v1/' + table;

        // Construire l'URL complète avant d'ouvrir la connexion
        if (action === 'select') {
            // Charger seulement les métadonnées, PAS l'image_data (lazy loading)
            url += '?select=id,title,description,created_at&order=created_at.desc&limit=500';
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
    slideshow = document.getElementById('slideshow');
    slideshowImg1 = document.getElementById('slideshow-img-1');
    slideshowImg2 = document.getElementById('slideshow-img-2');
    slideshowTitle = document.getElementById('slideshow-title');
    slideshowDescription = document.getElementById('slideshow-description');
    slideshowStop = document.getElementById('slideshow-stop');
    header = document.querySelector('header');
    slideshowClock = document.getElementById('slideshow-clock');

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

    if (slideshowStop) {
        slideshowStop.addEventListener('click', stopSlideshow);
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
        if (modal && modal.classList.contains('hidden') && !isSlideshowActive) return;

        if (e.key === 'ArrowLeft') {
            if (isSlideshowActive) {
                showNextSlideshowPhoto();
            } else {
                showPrevPhoto();
            }
        } else if (e.key === 'ArrowRight') {
            if (isSlideshowActive) {
                showNextSlideshowPhoto();
            } else {
                showNextPhoto();
            }
        } else if (e.key === 'Escape') {
            if (isSlideshowActive) {
                stopSlideshow();
            } else {
                closeModal();
            }
        } else if (e.key === 's' || e.key === 'S') {
            if (!isSlideshowActive && allPhotos.length > 0) {
                startSlideshow();
            }
        }
    });

    // Démarrer l'horloge
    updateClock();
    setInterval(updateClock, 1000);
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

    // Démarrer le slideshow automatiquement (une seule fois : sinon un second
    // démarrage réinitialise le slideshow et relance le compte des 30 s)
    if (photos.length > 0 && !isSlideshowActive && !hasAutoStartedSlideshow) {
        hasAutoStartedSlideshow = true;
        setTimeout(function() {
            if (!isSlideshowActive) startSlideshow();
        }, 2000);
    }
}

// Créer un élément photo
function createPhotoItem(photo, index) {
    var item = document.createElement('div');
    item.className = 'photo-item';

    var img = document.createElement('img');
    img.alt = photo.title || 'Photo';
    img.dataset.photoId = photo.id; // Stocker l'ID pour lazy loading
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

    // Lazy loading: charger l'image quand l'élément est visible
    loadImageForPhoto(photo.id, img);

    return item;
}

// Charger l'image d'une photo spécifique (lazy loading)
function loadImageForPhoto(photoId, imgElement) {
    var url = SUPABASE_URL + '/rest/v1/photos?id=eq.' + photoId + '&select=image_data';

    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.setRequestHeader('apikey', SUPABASE_KEY);
    xhr.setRequestHeader('Authorization', 'Bearer ' + SUPABASE_KEY);

    xhr.onload = function() {
        if (xhr.status >= 200 && xhr.status < 300) {
            try {
                var response = JSON.parse(xhr.responseText);
                if (response && response.length > 0 && response[0].image_data) {
                    imgElement.src = response[0].image_data;
                }
            } catch (e) {
                console.error('Erreur parsing image:', e);
            }
        }
    };

    xhr.onerror = function() {
        console.error('Erreur chargement image pour photo:', photoId);
    };

    xhr.send();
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

    modalImage.src = ''; // Effacer l'ancienne image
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

    // Charger l'image via lazy loading
    loadImageForPhotoWithCallback(photo.id, modalImage, null);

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

// ==================== HORLOGE ====================

function updateClock() {
    if (!slideshowClock) return;

    var now = new Date();
    var hours = now.getHours();
    var minutes = now.getMinutes();

    // Format HH:MM
    var timeStr = (hours < 10 ? '0' : '') + hours + ':' + (minutes < 10 ? '0' : '') + minutes;
    slideshowClock.textContent = timeStr;
}

// ==================== SLIDESHOW ====================

// Démarrer le slideshow
function startSlideshow() {
    if (allPhotos.length === 0) return;

    isSlideshowActive = true;
    slideshowIndex = 0;
    currentSlideshowImg = 1;

    // Cacher le header et la galerie
    if (header) header.classList.add('hidden');
    if (gallery) gallery.style.display = 'none';

    // Afficher le slideshow
    slideshow.classList.add('active');

    // Afficher la première photo
    showSlideshowPhoto(0);

    // Démarrer l'intervalle
    slideshowInterval = setInterval(showNextSlideshowPhoto, SLIDESHOW_INTERVAL);

    console.log('Slideshow démarré - Changement toutes les ' + (SLIDESHOW_INTERVAL / 1000) + ' secondes');
}

// Arrêter le slideshow
function stopSlideshow() {
    isSlideshowActive = false;

    if (slideshowInterval) {
        clearInterval(slideshowInterval);
        slideshowInterval = null;
    }

    if (fadeEndTimer) {
        clearTimeout(fadeEndTimer);
        fadeEndTimer = null;
    }

    // Cacher le slideshow
    slideshow.classList.remove('active');

    // Réafficher le header et la galerie
    if (header) header.classList.remove('hidden');
    if (gallery) gallery.style.display = 'block';

    console.log('Slideshow arrêté');
}

// Afficher une photo du slideshow
function showSlideshowPhoto(index) {
    if (index >= allPhotos.length) {
        index = 0;
    } else if (index < 0) {
        index = allPhotos.length - 1;
    }

    slideshowIndex = index;
    var photo = allPhotos[index];

    // Déterminer quelle image utiliser pour le fondu
    var currentImg = currentSlideshowImg === 1 ? slideshowImg1 : slideshowImg2;
    var nextImg = currentSlideshowImg === 1 ? slideshowImg2 : slideshowImg1;

    // Charger l'image via lazy loading
    loadImageForPhotoWithCallback(photo.id, nextImg, function() {
        // Faire le fondu une fois l'image chargée
        nextImg.classList.add('active');

        if (fadeEndTimer) clearTimeout(fadeEndTimer);
        fadeEndTimer = setTimeout(function() {
            fadeEndTimer = null;
            currentImg.classList.remove('active');
        }, FADE_DURATION);

        // Inverser pour le prochain changement
        currentSlideshowImg = currentSlideshowImg === 1 ? 2 : 1;
    });
}

    // Mettre à jour les infos
    slideshowTitle.textContent = photo.title || 'Sans titre';
    slideshowDescription.textContent = photo.description || '';

    // Faire le fondu. L'ancienne image est retirée seulement une fois le fondu
    // terminé, sinon les deux images sont à opacity 0 en même temps : on voit
    // le fond noir, puis la nouvelle apparaît en fondu depuis le noir.
    nextImg.classList.add('active');

    if (fadeEndTimer) clearTimeout(fadeEndTimer);
    fadeEndTimer = setTimeout(function() {
        fadeEndTimer = null;
        currentImg.classList.remove('active');
    }, FADE_DURATION);

    // Inverser pour le prochain changement
    currentSlideshowImg = currentSlideshowImg === 1 ? 2 : 1;
}

// Photo suivante du slideshow
function showNextSlideshowPhoto() {
    var nextIndex = slideshowIndex + 1;
    if (nextIndex >= allPhotos.length) {
        nextIndex = 0;
    }
    showSlideshowPhoto(nextIndex);
}

// Version avec callback pour le slideshow
function loadImageForPhotoWithCallback(photoId, imgElement, callback) {
    var url = SUPABASE_URL + '/rest/v1/photos?id=eq.' + photoId + '&select=image_data';

    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.setRequestHeader('apikey', SUPABASE_KEY);
    xhr.setRequestHeader('Authorization', 'Bearer ' + SUPABASE_KEY);

    xhr.onload = function() {
        if (xhr.status >= 200 && xhr.status < 300) {
            try {
                var response = JSON.parse(xhr.responseText);
                if (response && response.length > 0 && response[0].image_data) {
                    imgElement.src = response[0].image_data;
                    if (callback) callback();
                }
            } catch (e) {
                console.error('Erreur parsing image:', e);
            }
        }
    };

    xhr.onerror = function() {
        console.error('Erreur chargement image pour photo:', photoId);
    };

    xhr.send();
}
