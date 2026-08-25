(() => {
    const mapBox = document.getElementById('map');
    if (!mapBox || typeof mapboxgl === 'undefined') return;

    mapboxgl.accessToken =
        'pk.eyJ1IjoibXVoYW1tYWRpbXJhbjIyMyIsImEiOiJja3hqMnAzODgwZ2F5Mm5wbnl6ejNqMzlzIn0.UY756TULbj_-9MFRDGfYrw';

    const locations = JSON.parse(mapBox.dataset.locations || '[]');
    const tourName = mapBox.dataset.tourName || 'Tour location';
    const escapeHtml = value => String(value).replace(/[&<>'"]/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
    })[character]);
    const map = new mapboxgl.Map({
        container: 'map',
        style: 'mapbox://styles/mapbox/streets-v12',
        scrollZoom: true
    });

    map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    const bounds = new mapboxgl.LngLatBounds();

    locations.forEach(location => {
        const markerElement = document.createElement('div');
        markerElement.className = 'marker';
        const destination = location.address || location.description;
        const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${location.coordinates[1]},${location.coordinates[0]}`)}`;

        const popup = new mapboxgl.Popup({ offset: 30 }).setHTML(`
            <strong>${escapeHtml(tourName)}</strong>
            <p>Day ${escapeHtml(location.day)}: ${escapeHtml(location.description)}</p>
            <p>${escapeHtml(destination)}</p>
            <a class="location-link" href="${directionsUrl}" target="_blank" rel="noopener noreferrer">Get directions</a>
        `);

        const marker = new mapboxgl.Marker({ element: markerElement, anchor: 'bottom' })
            .setLngLat(location.coordinates)
            .addTo(map);

        markerElement.setAttribute('aria-label', `View ${location.description}`);
        markerElement.setAttribute('role', 'button');
        markerElement.addEventListener('click', event => {
            event.stopPropagation();
            if (popup.isOpen()) {
                popup.remove();
            } else {
                popup.setLngLat(location.coordinates).addTo(map);
            }
        });

        bounds.extend(location.coordinates);
    });

    if (locations.length > 0) {
        map.fitBounds(bounds, {
            padding: { top: 200, bottom: 150, left: 100, right: 100 }
        });
    }
})();
