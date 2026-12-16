// VisionOS 3D Interactive Parallax & Specular Glare System

class SpatialParallax {
  init() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    this.bindHoverElements();

    // Re-bind when DOM changes (dynamic track grids, playlists, etc.)
    const observer = new MutationObserver(() => {
      this.bindHoverElements();
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  bindHoverElements() {
    const cards = document.querySelectorAll('.tilt-card:not([data-tilt-bound])');
    cards.forEach(card => {
      card.setAttribute('data-tilt-bound', 'true');
      this.attachTilt(card);
    });
  }

  attachTilt(element) {
    let bounds = null;

    const onMouseEnter = () => {
      bounds = element.getBoundingClientRect();
    };

    const onMouseMove = (e) => {
      if (!bounds) bounds = element.getBoundingClientRect();
      const mouseX = e.clientX - bounds.left;
      const mouseY = e.clientY - bounds.top;

      const xPct = mouseX / bounds.width - 0.5;
      const yPct = mouseY / bounds.height - 0.5;

      const maxTilt = 12; // degrees
      const rotateX = -yPct * maxTilt;
      const rotateY = xPct * maxTilt;

      element.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`;

      // Dynamic specular glass reflection
      const glareX = (mouseX / bounds.width) * 100;
      const glareY = (mouseY / bounds.height) * 100;
      element.style.backgroundImage = `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.15) 0%, transparent 60%)`;
    };

    const onMouseLeave = () => {
      element.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
      element.style.backgroundImage = 'none';
      bounds = null;
    };

    element.addEventListener('mouseenter', onMouseEnter);
    element.addEventListener('mousemove', onMouseMove);
    element.addEventListener('mouseleave', onMouseLeave);
  }
}

export const spatialParallax = new SpatialParallax();
