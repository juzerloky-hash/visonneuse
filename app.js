// Configuration Supabase (même projet que wishlist-copaing)
var SUPABASE_URL = 'https://prkzmvxjgcmedfenicqk.supabase.co';
var SUPABASE_KEY = 'sb_publishable_Nngq_11QUQMSL3ksH9nOGA_0MAj8ubp';
var supabase = null;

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

    // Initialiser Supabase
    if (typeof supabase !== 'undefined') {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        loadPhotos();
    } else {
        showError('Supabase non chargé');
    }

    // Event listeners
    if (retryBtn) {
        retryBtn.addEventListener('click', loadPhotos);
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }

    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeModal();
            }
        });
    }
}

// Charger les photos depuis Supabase
function loadPhotos() {
    showLoading();
    hideError();
    hideEmpty();

    if (!supabase) {
        showError('Supabase non initialisé');
        return;
    }

    // Remplacer 'photos' par le nom de votre table Supabase
    supabase
        .from('photos')
        .select('*')
        .order('created_at', { ascending: false })
        .then(function(response) {
            hideLoading();
            if (response.error) {
                console.error('Erreur:', response.error);
                showError('Erreur lors du chargement');
            } else if (response.data && response.data.length > 0) {
                displayPhotos(response.data);
            } else {
                showEmpty();
            }
        })
        .catch(function(error) {
            hideLoading();
            console.error('Erreur:', error);
            showError('Erreur de connexion');
        });
}

// Afficher les photos dans la galerie
function displayPhotos(photos) {
    gallery.innerHTML = '';

    var photoGrid = document.createElement('div');
    photoGrid.className = 'photo-grid';

    for (var i = 0; i < photos.length; i++) {
        var photo = photos[i];
        var photoItem = createPhotoItem(photo);
        photoGrid.appendChild(photoItem);
    }

    gallery.appendChild(photoGrid);
}

// Créer un élément photo
function createPhotoItem(photo) {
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
        openModal(photo);
    });

    return item;
}

// Ouvrir le modal avec la photo
function openModal(photo) {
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

    modal.classList.remove('hidden');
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
