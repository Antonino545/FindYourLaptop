class Property:
    def __init__(self, name, prob, Col):
        self.name = name
        self.prob = prob
        self.Column = Col

    def __str__(self):
        return f'Column: {self.Column}, Name: {self.name}, Prob: {self.prob}'
    def tostringNoColumn(self):
        return f'{self.name}, {self.prob}'
    def tostringNoColumnNOProb(self):
        return f'{self.name}'
    def to_dictWithoutCoulmn(self):
        return {
            "name": self.name,
            "prob": self.prob,
        }
    def returnRigid(self):
        return {
            "name": self.name,
            "Column": self.Column
        }