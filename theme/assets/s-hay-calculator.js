class SHayCalculator extends HTMLElement {
  #ac;

  connectedCallback() {
    this.#ac?.abort();
    this.#ac = new AbortController();
    const options = { signal: this.#ac.signal };
    this.addEventListener('input', () => this.#update(), options);
    this.querySelector('[name="animal"]').addEventListener('change', (event) => {
      this.querySelector('[name="weight"]').value = event.target.selectedOptions[0].dataset.weight;
      this.#update();
    }, options);
    this.#update();
  }

  disconnectedCallback() {
    this.#ac?.abort();
  }

  #number(name) {
    return Math.max(0, Number(this.querySelector(`[name="${name}"]`).value) || 0);
  }

  #update() {
    const rate = this.#number('animal') / 100;
    const waste = Math.min(60, this.#number('waste')) / 100;
    const eaten = this.#number('count') * this.#number('weight') * rate;
    const daily = eaten * (1 + waste);
    const bale = this.#number('bale');
    const bales = bale > 0 ? Math.ceil((daily * 30) / bale - 1e-6) : 0;
    this.querySelector('[data-daily]').textContent = Math.round(daily).toLocaleString();
    this.querySelector('[data-monthly]').textContent = Math.round(daily * 30).toLocaleString();
    this.querySelector('[data-bales]').textContent = bales.toLocaleString();
  }
}

customElements.define('s-hay-calculator', SHayCalculator);
