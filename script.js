/**
 * ============================================================
 * B&A PORTFOLIO — script.js
 * JavaScript principal — ES6 Vanilla
 * Tous les commentaires sont en français.
 * ============================================================
 */

'use strict';


/* ============================================================
   1. ATTENTE DU CHARGEMENT DU DOM
   On attend que le DOM soit complètement chargé avant d'exécuter
   tout le code JavaScript pour éviter les erreurs de sélection.
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {

  // Initialisation de tous les modules
  initMobileMenu();
  initStickyHeader();
  initHoverVideoPreview();   // ← NOUVEAU : hover swap img → vidéo
  initVideoModal();
  initScrollAnimations();
  registerServiceWorker();

});


/* ============================================================
   2. MODULE : MENU MOBILE (HAMBURGER)
   Gère l'ouverture et la fermeture du menu de navigation mobile
   via le bouton hamburger. Ferme également le menu lors du clic
   sur un lien de navigation.
   ============================================================ */
function initMobileMenu() {
  // Sélection des éléments nécessaires
  const hamburger  = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-nav-link');

  // Vérification que les éléments existent bien dans le DOM
  if (!hamburger || !mobileMenu) return;

  /**
   * Fonction pour basculer l'état du menu mobile.
   * Applique/retire les classes CSS et met à jour les attributs ARIA.
   */
  function toggleMenu() {
    const isOpen = mobileMenu.classList.contains('is-open');

    // Basculer les classes CSS d'animation
    hamburger.classList.toggle('is-active');
    mobileMenu.classList.toggle('is-open');

    // Mise à jour des attributs d'accessibilité (ARIA)
    hamburger.setAttribute('aria-expanded', String(!isOpen));
    mobileMenu.setAttribute('aria-hidden', String(isOpen));

    // Bloquer / débloquer le défilement du body quand le menu est ouvert
    document.body.style.overflow = isOpen ? '' : 'hidden';
  }

  /**
   * Fonction pour fermer le menu proprement.
   */
  function closeMenu() {
    hamburger.classList.remove('is-active');
    mobileMenu.classList.remove('is-open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileMenu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // Événement de clic sur le bouton hamburger
  hamburger.addEventListener('click', toggleMenu);

  // Fermer le menu quand un lien de navigation est cliqué
  mobileLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Fermer le menu si l'utilisateur appuie sur la touche Échap
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
      closeMenu();
    }
  });
}


/* ============================================================
   3. MODULE : EN-TÊTE STICKY AU DÉFILEMENT
   Ajoute une classe CSS 'scrolled' à l'en-tête lorsque
   l'utilisateur fait défiler la page, ce qui déclenche
   l'effet de flou et de fond opaque via CSS.
   ============================================================ */
function initStickyHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;

  // Seuil de défilement en pixels à partir duquel l'en-tête change d'aspect
  const SCROLL_THRESHOLD = 50;

  /**
   * Gestionnaire de l'événement de défilement.
   * Utilise requestAnimationFrame pour optimiser les performances.
   */
  let ticking = false;

  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        if (window.scrollY > SCROLL_THRESHOLD) {
          header.classList.add('scrolled');
        } else {
          header.classList.remove('scrolled');
        }
        ticking = false;
      });
      ticking = true;
    }
  }

  // Écouter l'événement de défilement
  window.addEventListener('scroll', onScroll, { passive: true });

  // Vérifier l'état initial au chargement (si la page est déjà scrollée)
  onScroll();
}


/* ============================================================
   4. MODULE : HOVER SWAP — PREVIEW VIDÉO AU SURVOL
   Chaque carte possède :
     • un <img class="card-cover">   → couverture statique
     • un <video class="card-preview"> → preview muette en boucle
   Le CSS gère l'opacité (fade entre img et video).
   Ce module JavaScript gère uniquement play() / pause() de
   l'élément <video> pour économiser les ressources.
   ============================================================ */
function initHoverVideoPreview() {
  // Sélectionner toutes les cartes possédant une preview vidéo
  const cards = document.querySelectorAll('.video-card');

  cards.forEach((card) => {
    const video = card.querySelector('.card-preview');

    // Si la carte n'a pas d'élément <video>, on passe
    if (!video) return;

    /**
     * Au survol de la souris (mouseenter) :
     * On lance la lecture de la vidéo preview.
     * La vidéo a preload="none" donc le navigateur ne charge
     * les données qu'au moment du survol → économie de bande passante.
     */
    card.addEventListener('mouseenter', () => {
      // Réinitialiser au début pour un démarrage propre
      video.currentTime = 0;

      // play() retourne une Promise — on gère le rejet possible
      // (ex : navigateurs qui bloquent l'autoplay)
      const playPromise = video.play();

      if (playPromise !== undefined) {
        playPromise.catch((erreur) => {
          // Lecture bloquée par la politique du navigateur : on ignore silencieusement
          // (le CSS garde quand même l'effet visuel de transition)
          console.info('B&A : lecture preview bloquée par le navigateur.', erreur.message);
        });
      }
    });

    /**
     * Quand la souris quitte la carte (mouseleave) :
     * On met la vidéo en pause ET on la remet à zéro,
     * prête pour le prochain survol.
     */
    card.addEventListener('mouseleave', () => {
      video.pause();
      video.currentTime = 0;
    });

    /**
     * Support clavier (focus / blur) :
     * Pour les utilisateurs naviguant au clavier,
     * on reproduit le même comportement au focus.
     */
    card.addEventListener('focus', () => {
      video.currentTime = 0;
      video.play().catch(() => {
        /* Lecture bloquée — ignoré silencieusement */
      });
    });

    card.addEventListener('blur', () => {
      video.pause();
      video.currentTime = 0;
    });
  });
}


/* ============================================================
   5. MODULE : MODAL VIDÉO (HTML5)
   Gère l'ouverture et la fermeture de la fenêtre modale
   pour la lecture de tes vidéos locales (.mp4).
   ============================================================ */
function initVideoModal() {
  // Sélection des éléments du modal
  const modal        = document.getElementById('video-modal');
  const modalClose   = document.getElementById('modal-close');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const videoPlayer  = document.getElementById('modal-video-player');

  // Sélection de toutes les cartes vidéo du portfolio
  const videoCards   = document.querySelectorAll('.video-card');

  // Vérification que tous les éléments nécessaires existent
  if (!modal || !videoPlayer || !videoCards.length) return;

  /**
   * Ouvre le modal et charge la vidéo locale.
   */
  function openModal(videoUrl) {
    // Injecter le chemin du fichier .mp4 dans le src du lecteur vidéo
    videoPlayer.setAttribute('src', videoUrl);

    // Afficher le modal
    modal.classList.add('is-active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // Forcer la lecture
    videoPlayer.play().catch(error => {
      console.log("Lecture automatique bloquée par le navigateur :", error);
    });

    setTimeout(() => modalClose?.focus(), 100);
  }

  /**
   * Ferme le modal et VIDE le lecteur HTML5.
   * C'est crucial pour stopper l'audio.
   */
  function closeModal() {
    // Mettre en pause et réinitialiser
    videoPlayer.pause();
    videoPlayer.currentTime = 0;
    videoPlayer.setAttribute('src', '');

    // Retirer le modal
    modal.classList.remove('is-active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // — Attacher les événements à chaque carte vidéo —
  videoCards.forEach(card => {
    card.addEventListener('click', () => {
      // Récupérer l'URL (.mp4) depuis l'attribut data-video-url
      const videoUrl = card.dataset.videoUrl;

      if (videoUrl && videoUrl.trim() !== '') {
        openModal(videoUrl);
      }
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });
  });

  // — Fermeture du modal —
  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }

  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', closeModal);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-active')) {
      closeModal();
    }
  });
}

/* ============================================================
   6. MODULE : ANIMATIONS AU DÉFILEMENT
   Utilise l'API IntersectionObserver pour déclencher des
   animations CSS au moment où les sections entrent dans
   le viewport, donnant un effet de révélation progressive.
   ============================================================ */
function initScrollAnimations() {
  // Vérifier si le navigateur supporte IntersectionObserver
  if (!('IntersectionObserver' in window)) return;

  // Sélectionner tous les éléments à animer
  const animatableElements = document.querySelectorAll(
    '.video-card, .service-item, .contact-block, .about-grid, .section-header'
  );

  /**
   * Configuration de l'observateur :
   * - threshold : 0.1 = déclencher quand 10% de l'élément est visible
   * - rootMargin : commencer l'animation légèrement avant que l'élément
   *   ne soit entièrement visible pour un meilleur ressenti visuel
   */
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -40px 0px',
  };

  /**
   * Callback appelé par l'observateur pour chaque élément observé.
   * @param {IntersectionObserverEntry[]} entries - Les entrées observées.
   * @param {IntersectionObserver} observer - L'observateur lui-même.
   */
  const onIntersect = (entries, observer) => {
    entries.forEach((entry, index) => {
      if (entry.isIntersecting) {
        // Ajouter un délai en cascade pour les grilles d'éléments
        const delay = (entry.target.dataset.animDelay || 0);
        setTimeout(() => {
          entry.target.classList.add('is-visible');
        }, delay);

        // Arrêter d'observer cet élément une fois animé (performance)
        observer.unobserve(entry.target);
      }
    });
  };

  // Créer l'observateur
  const observer = new IntersectionObserver(onIntersect, observerOptions);

  // Préparer et observer chaque élément
  animatableElements.forEach((el, index) => {
    // Appliquer un état initial masqué via style inline
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';

    // Délai en cascade pour les cartes du portfolio (effet vague)
    const isCard = el.classList.contains('video-card') || el.classList.contains('service-item');
    if (isCard) {
      el.dataset.animDelay = (index % 3) * 80; // Décalage de 80ms par colonne
    }

    // Observer l'élément
    observer.observe(el);
  });

  /**
   * Ajouter les styles CSS pour la classe 'is-visible' via JS
   * (alternative : les définir dans le CSS, mais ici on garde
   * le tout dans le JS pour la gestion dynamique des délais).
   */
  const styleSheet = document.createElement('style');
  styleSheet.textContent = `
    .is-visible {
      opacity: 1 !important;
      transform: translateY(0) !important;
    }
  `;
  document.head.appendChild(styleSheet);
}


/* ============================================================
   7. MODULE : ENREGISTREMENT DU SERVICE WORKER (PWA)
   Enregistre le service worker pour permettre le fonctionnement
   hors ligne et l'installation de l'application comme une PWA.
   ============================================================ */
function registerServiceWorker() {
  // Vérifier la compatibilité du navigateur avec les Service Workers
  if (!('serviceWorker' in navigator)) {
    console.log('B&A : Les Service Workers ne sont pas supportés par ce navigateur.');
    return;
  }

  /**
   * Enregistrer le service worker.
   * L'enregistrement est fait après le chargement de la page
   * pour ne pas impacter les performances initiales.
   */
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/', // Portée : tout le site
      });

      console.log('B&A : Service Worker enregistré avec succès.', registration.scope);

      // Vérifier si une mise à jour est disponible
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        console.log('B&A : Nouvelle version du Service Worker détectée.');

        newWorker?.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            console.log('B&A : Mise à jour disponible. Rechargez la page pour en bénéficier.');
          }
        });
      });

    } catch (error) {
      // En cas d'erreur (fichier introuvable, HTTPS requis, etc.)
      console.warn('B&A : Échec de l\'enregistrement du Service Worker.', error);
    }
  });
}
