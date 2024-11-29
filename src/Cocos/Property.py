class Property:
    def __init__(self, name, prob, Col):
        self.name = name
        self.prob = prob
        self.Column = Col

    def __str__(self):
        return f'Column: {self.Column}, Name: {self.name}, Prob: {self.prob}'
    def tostringNoColumn(self):
        return f'Name: {self.name}, Prob: {self.prob}'
    def tostringNoColumnNOProb(self):
        return f'Name: {self.name}'
    def to_dict(self):
        return {
            "name": self.name,
            "value": self.prob,
            "Column": self.Column
        }
    def returnRigid(self):
        return {
            "name": self.name,
            "Column": self.Column
        }