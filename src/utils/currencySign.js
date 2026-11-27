function currencySign(amount) {
    if (amount == null || isNaN(amount)) {
        return 'FCFA 0';
    }
    return `FCFA ${Math.round(amount)}`;
}

export default currencySign;