class Property:
    def __init__(self, name, prob, nItem, Col):
        self.name = name
        self.prob = prob
        self.nItem = nItem
        self.Col = Col

    def __str__(self):
        return f'   Column: {self.Col}, Name: {self.name}, Prob: {self.prob}, Count: {self.nItem}'

    def to_dict(self):
        return {
            "name": self.name,
            "value": self.prob,
            "count": self.nItem,
            "column": self.Col
        }